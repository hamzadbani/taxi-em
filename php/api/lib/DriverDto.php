<?php
declare(strict_types=1);

namespace EmTaxi\Api;

final class DriverDto
{
    /** @param array<string, mixed> $r */
    public static function toWire(array $r): array
    {
        return [
            'id' => (int) $r['id'],
            'name' => (string) $r['name'],
            'phone' => (string) $r['phone'],
            'vehicle' => (string) $r['vehicle'],
            'rating' => isset($r['rating']) ? (float) $r['rating'] : 0.0,
            'notes' => (string) ($r['notes'] ?? ''),
            'hasPhoto' => !empty($r['photo_filename']),
        ];
    }
}
