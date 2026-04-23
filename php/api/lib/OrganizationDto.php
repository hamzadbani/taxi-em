<?php
declare(strict_types=1);

namespace EmTaxi\Api;

final class OrganizationDto
{
    /** @param array<string, mixed> $r */
    public static function toWire(array $r): array
    {
        return [
            'id' => (int) $r['id'],
            'name' => (string) $r['name'],
            'notes' => (string) ($r['notes'] ?? ''),
        ];
    }
}
