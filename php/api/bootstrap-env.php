<?php
declare(strict_types=1);

/**
 * Load php/api/.env into the process (getenv / $_ENV) when present.
 * Used on Hostinger: CI writes .env on each deploy; Docker/local can keep using real env vars.
 */
$envFile = __DIR__ . '/.env';
if (!is_readable($envFile)) {
    return;
}

$raw = file($envFile, FILE_IGNORE_NEW_LINES);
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
