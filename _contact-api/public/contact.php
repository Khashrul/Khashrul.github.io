<?php

/**
 * POST /contact.php — the portfolio contact form posts here.
 * Only this public/ folder should be the web root; .env, src/ and vendor/ stay above it.
 */

declare(strict_types=1);

use ContactApi\Config;
use ContactApi\ContactHandler;
use ContactApi\Mailer;
use ContactApi\RateLimiter;

$base = dirname(__DIR__);
require $base . '/vendor/autoload.php';

ini_set('display_errors', '0');

$config = Config::load($base . '/.env');
$token = $config->get('HOSTINGER_MAIL_TOKEN');
$mailboxId = $config->get('HOSTINGER_MAILBOX_ID');

$handler = new ContactHandler(
    allowedOrigins: $config->list('ALLOWED_ORIGINS'),
    recipient: $config->get('CONTACT_TO', 'hello@khashrul.dev'),
    limiter: new RateLimiter(
        $base . '/storage/ratelimit',
        $config->get('IP_HASH_SALT', 'unset-salt'),
        $config->int('RATE_LIMIT_PER_HOUR', 5),
    ),
    mailer: ($token !== '' && $mailboxId !== '') ? new Mailer($token, $mailboxId) : null,
);

[$status, $headers, $body] = $handler->handle(
    method: $_SERVER['REQUEST_METHOD'] ?? 'GET',
    origin: $_SERVER['HTTP_ORIGIN'] ?? '',
    ip: $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0',
    contentLength: (int) ($_SERVER['CONTENT_LENGTH'] ?? 0),
    post: $_POST,
);

http_response_code($status);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
foreach ($headers as $name => $value) {
    header($name . ': ' . $value);
}
if ($body !== null) {
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}
