<?php

declare(strict_types=1);

namespace ContactApi;

/**
 * Sliding one-hour window per visitor, stored as small files.
 * Files are named by a salted hash of the IP, so raw IP addresses are never written to disk,
 * and each file only holds timestamps from the last hour.
 */
final class RateLimiter
{
    private const WINDOW = 3600;

    public function __construct(
        private string $dir,
        private string $salt,
        private int $limit,
    ) {
    }

    /** Records an attempt and returns false when the visitor is over the limit. */
    public function hit(string $ip, ?int $now = null): bool
    {
        $now ??= time();
        if (!is_dir($this->dir) && !mkdir($this->dir, 0700, true) && !is_dir($this->dir)) {
            return true; // fail open: a storage problem should not block real messages
        }

        $file = $this->dir . '/' . hash('sha256', $this->salt . '|' . $ip) . '.json';
        $fh = fopen($file, 'c+');
        if ($fh === false) {
            return true;
        }

        try {
            flock($fh, LOCK_EX);
            $raw = stream_get_contents($fh);
            $hits = is_string($raw) && $raw !== '' ? (json_decode($raw, true) ?: []) : [];
            $hits = array_values(array_filter($hits, static fn ($t) => is_int($t) && $t > $now - self::WINDOW));

            if (count($hits) >= $this->limit) {
                return false;
            }

            $hits[] = $now;
            ftruncate($fh, 0);
            rewind($fh);
            fwrite($fh, json_encode($hits));

            return true;
        } finally {
            flock($fh, LOCK_UN);
            fclose($fh);
        }
    }

    /** Deletes files for visitors who have been quiet for over an hour. Called occasionally. */
    public function prune(?int $now = null): void
    {
        $now ??= time();
        foreach (glob($this->dir . '/*.json') ?: [] as $file) {
            if (filemtime($file) < $now - self::WINDOW) {
                @unlink($file);
            }
        }
    }
}
