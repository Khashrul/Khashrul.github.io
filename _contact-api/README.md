# Contact API

A small PHP endpoint behind the portfolio's contact form. It checks each message and delivers it to
**hello@khashrul.dev** through the Hostinger Mail API (`hostinger/mail-api-php-sdk`).

The portfolio itself stays on GitHub Pages. This folder starts with `_`, so GitHub Pages (Jekyll)
does not publish it. It has to run on a PHP host: Hostinger, where the mailbox lives.

```
_contact-api/
├── public/contact.php   ← the only file the web server should expose (the web root)
├── src/                 ← validation, rate limiting, Hostinger mailer
├── storage/             ← rate-limit files (salted IP hashes, kept one hour)
├── .env.example         ← copy to .env and fill in; .env is git-ignored
└── composer.json
```

## What it protects against

| Risk | Protection |
|---|---|
| Leaked mailbox token | Token lives only in `.env` above the web root. It is never sent to the browser. |
| Other sites using the endpoint | CORS allow-list (`ALLOWED_ORIGINS`); any other origin gets 403. |
| Spam and floods | Honeypot field, 5 messages per IP per hour, 20 KB request limit. |
| Being used to email strangers | The recipient is fixed in `.env`. Visitors can never choose who gets mail. |
| Header and HTML injection | Line breaks stripped from single-line fields; all values escaped in the email. |
| Personal data in logs | Failures log the error type and code only, never the message or address. |

## Deploy on Hostinger

1. **Get the API credentials.** In hPanel, open the hello@khashrul.dev mailbox and create a Mail API
   token. Note the token and the mailbox **resource ID**.
2. **Create a subdomain**, for example `api.khashrul.dev`, and set its document root to this
   folder's `public/` directory (for example `domains/khashrul.dev/contact-api/public`).
3. **Upload this folder** (without `vendor/`) to that location, for example with Git or the File Manager.
4. **Install dependencies over SSH:**
   ```bash
   cd ~/domains/khashrul.dev/contact-api
   composer install --no-dev --optimize-autoloader
   ```
5. **Configure:**
   ```bash
   cp .env.example .env
   php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"   # paste as IP_HASH_SALT
   chmod 600 .env
   ```
   Fill in `HOSTINGER_MAIL_TOKEN`, `HOSTINGER_MAILBOX_ID` and `IP_HASH_SALT`.
6. **Enable SSL** for the subdomain in hPanel (the form only posts to `https://` URLs).
7. **Point the form at it.** In the portfolio's `index.html`, set both `action` and `data-endpoint`
   on `#contact-form` to `https://api.khashrul.dev/contact.php`.
8. **Test:** send a message from the live site and check the hello@ inbox.

Requires PHP 8.2+ with `curl`, `json` and `mbstring` (all on by default at Hostinger).

## Responses

`{"ok":true}` on success. Otherwise `{"ok":false,"error":"<code>"}`:

| Status | `error` | Meaning |
|---|---|---|
| 403 | `origin` | Request didn't come from an allowed site |
| 405 | `method` | Not a POST |
| 413 | `too_large` | Body over 20 KB |
| 422 | `invalid` | Field errors in `fields` (`name`, `email`, `message`) |
| 429 | `rate_limited` | Over the hourly limit |
| 503 | `not_configured` | Token or mailbox ID missing in `.env` |
| 502 | `send_failed` | Hostinger rejected the message or couldn't be reached |

## Notes

- The Hostinger send API has no Reply-To field, so messages arrive **from** your own mailbox. Each
  email shows the visitor's address and a "Reply to …" button that opens a reply to them.
- If the site is ever put behind a proxy or CDN (for example Cloudflare), every visitor will share
  the proxy's IP. The rate limiter would then need the real client IP from the proxy's header.
- Rotate the token in hPanel if you ever think it has leaked; it gives full access to the mailbox.
