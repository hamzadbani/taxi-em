<?php
declare(strict_types=1);

namespace EmTaxi\Api;

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Firebase\JWT\ExpiredException;

final class JwtHelper
{
    public static function secret(): string
    {
        $s = getenv('JWT_SECRET') ?: '';
        if (strlen($s) < 32) {
            Http::jsonError('Server misconfiguration: JWT_SECRET must be at least 32 characters', 500, 'config');
        }
        return $s;
    }

    public static function ttlSeconds(): int
    {
        return (int) (getenv('JWT_TTL') ?: 86400);
    }

    public static function issue(int $userId, string $email, string $role): string
    {
        $now = time();
        $payload = [
            'sub' => $userId,
            'email' => $email,
            'role' => $role,
            'iat' => $now,
            'exp' => $now + self::ttlSeconds(),
        ];
        return JWT::encode($payload, self::secret(), 'HS256');
    }

    /** @return array{sub:int, email:string, role:string} */
    public static function verifyBearer(?string $header): array
    {
        if ($header === null || $header === '') {
            Http::jsonError('Missing Authorization header', 401, 'unauthorized');
        }
        if (!preg_match('/^Bearer\s+(\S+)$/i', $header, $m)) {
            Http::jsonError('Invalid Authorization header', 401, 'unauthorized');
        }
        $token = $m[1];
        try {
            $decoded = JWT::decode($token, new Key(self::secret(), 'HS256'));
        } catch (ExpiredException) {
            Http::jsonError('Token expired', 401, 'token_expired');
        } catch (\Throwable) {
            Http::jsonError('Invalid token', 401, 'invalid_token');
        }
        $arr = (array) $decoded;
        $sub = (int) ($arr['sub'] ?? 0);
        $email = (string) ($arr['email'] ?? '');
        $role = (string) ($arr['role'] ?? '');
        if ($sub <= 0 || $email === '') {
            Http::jsonError('Invalid token payload', 401, 'invalid_token');
        }
        return ['sub' => $sub, 'email' => $email, 'role' => $role];
    }
}
