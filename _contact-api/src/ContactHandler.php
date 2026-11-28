<?php

declare(strict_types=1);

namespace ContactApi;

/**
 * Turns one HTTP request into one response. No globals in here, so it can be tested directly.
 *
 * Responses are JSON: {"ok":true} or {"ok":false,"error":"<code>","fields":{...}}.
 * Error codes: origin, method, too_large, invalid, rate_limited, not_configured, send_failed.
 */
final class ContactHandler
{
    public const TOPICS = [
        'Platform architecture',
        'Payment & API integrations',
        'Senior full-stack or lead role',
        'Something else',
    ];

    private const MAX_BYTES = 20_000;

    /** @param list<string> $allowedOrigins */
    public function __construct(
        private array $allowedOrigins,
        private string $recipient,
        private RateLimiter $limiter,
        private ?Mailer $mailer,
        private ?\Closure $log = null,
    ) {
    }

    /**
     * @param array<string, mixed> $post
     * @return array{0:int, 1:array<string,string>, 2:array<string,mixed>|null}
     */
    public function handle(string $method, string $origin, string $ip, int $contentLength, array $post): array
    {
        $headers = [];
        $originAllowed = in_array($origin, $this->allowedOrigins, true);
        if ($originAllowed) {
            $headers['Access-Control-Allow-Origin'] = $origin;
            $headers['Vary'] = 'Origin';
        }

        if ($method === 'OPTIONS') {
            if (!$originAllowed) {
                return [403, $headers, null];
            }

            return [204, $headers + [
                'Access-Control-Allow-Methods' => 'POST',
                'Access-Control-Allow-Headers' => 'Content-Type, Accept',
                'Access-Control-Max-Age' => '600',
            ], null];
        }

        if (!$originAllowed) {
            return [403, $headers, ['ok' => false, 'error' => 'origin']];
        }
        if ($method !== 'POST') {
            return [405, $headers + ['Allow' => 'POST, OPTIONS'], ['ok' => false, 'error' => 'method']];
        }
        if ($contentLength > self::MAX_BYTES) {
            return [413, $headers, ['ok' => false, 'error' => 'too_large']];
        }

        // Honeypot filled in: answer like a success so bots learn nothing, but send nothing.
        if (trim((string) ($post['botcheck'] ?? '')) !== '') {
            return [200, $headers, ['ok' => true]];
        }

        [$data, $errors] = $this->validate($post);
        if ($errors !== []) {
            return [422, $headers, ['ok' => false, 'error' => 'invalid', 'fields' => $errors]];
        }

        if (!$this->limiter->hit($ip)) {
            return [429, $headers + ['Retry-After' => '3600'], ['ok' => false, 'error' => 'rate_limited']];
        }
        if (random_int(1, 50) === 1) {
            $this->limiter->prune();
        }

        if ($this->mailer === null) {
            $this->logLine('contact-api: not configured (token or mailbox id missing)');

            return [503, $headers, ['ok' => false, 'error' => 'not_configured']];
        }

        try {
            $this->mailer->send(
                [$this->recipient],
                'Portfolio contact',
                $this->subject($data),
                $this->textBody($data),
                $this->htmlBody($data),
            );
        } catch (\Throwable $e) {
            // Log the failure type and code only: never the visitor's message or address.
            $this->logLine(sprintf('contact-api: send failed (%s, code %d)', $e::class, (int) $e->getCode()));

            return [502, $headers, ['ok' => false, 'error' => 'send_failed']];
        }

        return [200, $headers, ['ok' => true]];
    }

    /**
     * @param array<string, mixed> $post
     * @return array{0: array{name:string,email:string,topic:string,message:string}, 1: array<string,string>}
     */
    public function validate(array $post): array
    {
        $name = $this->clean((string) ($post['name'] ?? ''), singleLine: true);
        $email = trim((string) ($post['email'] ?? ''));
        $topic = (string) ($post['topic'] ?? '');
        $message = $this->clean((string) ($post['message'] ?? ''), singleLine: false);

        $errors = [];
        if ($name === '') {
            $errors['name'] = 'Please enter your name.';
        } elseif (mb_strlen($name) > 100) {
            $errors['name'] = 'Please keep your name under 100 characters.';
        }

        if ($email === '') {
            $errors['email'] = 'Please enter your email.';
        } elseif (mb_strlen($email) > 150 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            $errors['email'] = 'That email doesn’t look right.';
        }

        if ($message === '') {
            $errors['message'] = 'Please write a short message.';
        } elseif (mb_strlen($message) < 10) {
            $errors['message'] = 'A little more detail, please (10 characters or more).';
        } elseif (mb_strlen($message) > 4000) {
            $errors['message'] = 'Please keep your message under 4,000 characters.';
        }

        if (!in_array($topic, self::TOPICS, true)) {
            $topic = 'Something else';
        }

        return [compact('name', 'email', 'topic', 'message'), $errors];
    }

    /** Strips control characters; single-line fields also lose line breaks (no header injection). */
    private function clean(string $value, bool $singleLine): string
    {
        if (!mb_check_encoding($value, 'UTF-8')) {
            return '';
        }
        $value = $singleLine
            ? preg_replace('/[\p{Cc}\p{Cf}]+/u', ' ', $value)
            : preg_replace('/[^\P{Cc}\n\t]+/u', '', str_replace(["\r\n", "\r"], "\n", $value));

        return trim((string) $value);
    }

    /** @param array{name:string,email:string,topic:string,message:string} $d */
    private function subject(array $d): string
    {
        return mb_substr('Portfolio: ' . $d['topic'] . ' — ' . $d['name'], 0, 150);
    }

    /** @param array{name:string,email:string,topic:string,message:string} $d */
    private function textBody(array $d): string
    {
        return "New message from your portfolio contact form.\n\n"
            . "Name:  {$d['name']}\n"
            . "Email: {$d['email']}\n"
            . "Topic: {$d['topic']}\n\n"
            . $d['message'] . "\n\n"
            . "To reply, write to {$d['email']} (replying to this email goes to your own mailbox).\n";
    }

    /** @param array{name:string,email:string,topic:string,message:string} $d */
    private function htmlBody(array $d): string
    {
        $e = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $mailto = 'mailto:' . rawurlencode($d['email'])
            . '?subject=' . rawurlencode('Re: ' . $d['topic']);

        return '<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.6;color:#14161a">'
            . '<p style="margin:0 0 16px;color:#61676f">New message from your portfolio contact form.</p>'
            . '<table style="border-collapse:collapse;margin:0 0 16px">'
            . '<tr><td style="padding:2px 16px 2px 0;color:#61676f">Name</td><td>' . $e($d['name']) . '</td></tr>'
            . '<tr><td style="padding:2px 16px 2px 0;color:#61676f">Email</td><td>' . $e($d['email']) . '</td></tr>'
            . '<tr><td style="padding:2px 16px 2px 0;color:#61676f">Topic</td><td>' . $e($d['topic']) . '</td></tr>'
            . '</table>'
            . '<div style="white-space:pre-wrap;padding:16px;border-radius:10px;background:#f6f5f1">' . $e($d['message']) . '</div>'
            . '<p style="margin:20px 0 0"><a href="' . $e($mailto) . '" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#14161a;color:#fff;text-decoration:none;font-weight:600">Reply to ' . $e($d['name']) . '</a></p>'
            . '</div>';
    }

    private function logLine(string $line): void
    {
        ($this->log ?? static fn (string $l) => error_log($l))($line);
    }
}
