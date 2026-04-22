<?php
declare(strict_types=1);

namespace EmTaxi\Api;

final class Http
{
    /**
     * Apache (and some rewrite stacks) omit `HTTP_AUTHORIZATION` from $_SERVER even when the
     * client sent `Authorization: Bearer …`. Try common fallbacks so JWT auth works.
     */
    public static function authorizationHeader(): ?string
    {
        $candidates = [
            $_SERVER['HTTP_AUTHORIZATION'] ?? null,
            $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? null,
            $_SERVER['Authorization'] ?? null,
        ];
        foreach ($candidates as $v) {
            if (is_string($v) && $v !== '') {
                return $v;
            }
        }
        $fromEnv = getenv('HTTP_AUTHORIZATION');
        if (is_string($fromEnv) && $fromEnv !== '') {
            return $fromEnv;
        }
        if (function_exists('apache_request_headers')) {
            foreach (apache_request_headers() as $key => $value) {
                if (strtolower((string) $key) === 'authorization' && is_string($value) && $value !== '') {
                    return $value;
                }
            }
        }
        return null;
    }

    public static function cors(): void
    {
        $allowed = self::allowedOrigins();
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

        if (in_array('*', $allowed, true)) {
            header('Access-Control-Allow-Origin: *');
        } elseif ($origin !== '' && in_array($origin, $allowed, true)) {
            header('Access-Control-Allow-Origin: ' . $origin);
            header('Vary: Origin');
        }

        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Authorization, Content-Type');
        header('Access-Control-Max-Age: 86400');
    }

    /** @return list<string> */
    private static function allowedOrigins(): array
    {
        $raw = getenv('CORS_ORIGINS') ?: 'http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:3000,http://localhost:3000';
        $parts = array_map('trim', explode(',', $raw));
        return array_values(array_filter($parts, static fn (string $s) => $s !== ''));
    }

    public static function json(mixed $data, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        // Avoid stale lists (e.g. GET /api/reservations) from browser disk cache.
        header('Cache-Control: private, no-store, no-cache, must-revalidate');
        header('Pragma: no-cache');
        echo json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        exit;
    }

    public static function jsonError(string $message, int $http = 400, ?string $code = null): never
    {
        $body = ['error' => true, 'message' => $message];
        if ($code !== null) {
            $body['code'] = $code;
        }
        self::json($body, $http);
    }

    public static function sendFile(string $absolutePath, string $mimeType): never
    {
        if (!is_readable($absolutePath)) {
            self::jsonError('Not found', 404, 'not_found');
        }
        $size = filesize($absolutePath);
        http_response_code(200);
        header('Content-Type: ' . $mimeType);
        header('Cache-Control: private, max-age=86400');
        if ($size !== false) {
            header('Content-Length: ' . (string) $size);
        }
        readfile($absolutePath);
        exit;
    }

    /** @return array<string, mixed> */
    public static function jsonBody(): array
    {
        $raw = file_get_contents('php://input') ?: '';
        if ($raw === '') {
            return [];
        }
        try {
            $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            self::jsonError('Invalid JSON body', 400, 'invalid_json');
        }
        return is_array($decoded) ? $decoded : [];
    }
}
