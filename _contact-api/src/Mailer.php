<?php

declare(strict_types=1);

namespace ContactApi;

use GuzzleHttp\Client;
use Hostinger\Api\SendApi;
use Hostinger\Configuration;
use Hostinger\Model\V1SendRequest;

/** Delivers a message through the Hostinger Mail API (hostinger/mail-api-php-sdk). */
class Mailer
{
    private SendApi $api;

    public function __construct(string $token, private string $mailboxId)
    {
        $config = (new Configuration())->setAccessToken($token);
        $this->api = new SendApi(
            config: $config,
            client: new Client([
                'base_uri' => $config->getHost(),
                'timeout' => 10,
                'connect_timeout' => 5,
            ]),
        );
    }

    /**
     * @param list<string> $to
     * @throws \Hostinger\ApiException when Hostinger rejects the request or cannot be reached
     */
    public function send(array $to, string $displayName, string $subject, string $text, string $html): void
    {
        $request = (new V1SendRequest())
            ->setTo($to)
            ->setDisplayName($displayName)
            ->setSubject($subject)
            ->setText($text)
            ->setHtml($html);

        $this->api->sendEmail($this->mailboxId, $request);
    }
}
