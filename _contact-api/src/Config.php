<?php

declare(strict_types=1);

namespace ContactApi;

/**
 * Reads settings from a KEY=VALUE .env file, with real environment variables taking precedence.
 * Kept dependency-free on purpose: the endpoint only needs a handful of flat strings.
 */
final class Config
{
    /** @param array<string, string> $values */
    private function __construct(private array $values)
    {
    }

    public static function load(string $envFile): self
    {
        $values = [];
        if (is_readable($envFile)) {
            foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
                $line = trim($line);
                if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
                    continue;
                }
                [$key, $value] = array_map('trim', explode('=', $line, 2));
                $values[$key] = trim($value, "\"'");
            }
        }
        foreach ($values as $key => $_) {
            $fromEnv = getenv($key);
            if ($fromEnv !== false && $fromEnv !== '') {
                $values[$key] = $fromEnv;
            }
        }

        return new self($values);
    }

    public function get(string $key, string $default = ''): string
    {
        $value = $this->values[$key] ?? $default;

        // An unfilled "[PLACEHOLDER]" from .env.example counts as missing.
        return str_starts_with($value, '[') ? $default : $value;
    }

    public function int(string $key, int $default): int
    {
        $value = $this->get($key);

        return ctype_digit($value) ? (int) $value : $default;
    }

    /** @return list<string> */
    public function list(string $key): array
    {
        return array_values(array_filter(array_map('trim', explode(',', $this->get($key)))));
    }
}
