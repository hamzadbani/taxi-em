<?php
declare(strict_types=1);

/**
 * Load env files into the process (getenv / $_ENV).
 * 1) Repository root `.env` (same file as Vite; PHP reads only keys it needs, e.g. WHATSAPP_*).
 * 2) `php/api/.env` if present — overrides root (Hostinger / Docker often set this).
 */
$loadEnvFile = static function (string $path): void {
    if (!is_readable($path)) {
        return;
    }
    $raw = file($path, FILE_IGNORE_NEW_LINES);
    if ($raw === false) {
        return;
    }
    foreach ($raw as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#')) {
            continue;
        }
        $eq = strpos($line, '=');
        if ($eq === false) {
            continue;
        }
        $key = trim(substr($line, 0, $eq));
        if ($key === '') {
            continue;
        }
        $value = trim(substr($line, $eq + 1));
        if ($value !== '' && $value[0] === '"' && str_ends_with($value, '"')) {
            $value = stripcslashes(substr($value, 1, -1));
        } elseif ($value !== '' && $value[0] === "'" && str_ends_with($value, "'")) {
            $value = str_replace("\\'", "'", substr($value, 1, -1));
        }
        putenv($key . '=' . $value);
        $_ENV[$key] = $value;
    }
};

// Repo root: php/api → php → project root
$repoRoot = dirname(__DIR__, 2);
$loadEnvFile($repoRoot . DIRECTORY_SEPARATOR . '.env');
$loadEnvFile(__DIR__ . DIRECTORY_SEPARATOR . '.env');
