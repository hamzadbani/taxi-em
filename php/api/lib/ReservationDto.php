<?php
declare(strict_types=1);

namespace EmTaxi\Api;

final class ReservationDto
{
    /** @param array<string, mixed> $r */
    public static function toWire(array $r): array
    {
        $out = $r;
        $out['id'] = (int) $r['id'];
        foreach (['date', 'end'] as $k) {
            if (isset($r[$k]) && is_string($r[$k]) && $r[$k] !== '') {
                try {
                    $d = new \DateTimeImmutable($r[$k]);
                    $out[$k] = $d->format(\DateTimeInterface::ATOM);
                } catch (\Throwable) {
                    $out[$k] = $r[$k];
                }
            }
        }
        $out['price'] = isset($r['price']) ? (float) $r['price'] : 0.0;
        $out['passengers'] = isset($r['passengers']) ? (int) $r['passengers'] : 1;
        $out['childrenCount'] = isset($r['childrenCount']) ? (int) $r['childrenCount'] : 0;
        $out['baggage'] = isset($r['baggage']) ? (string) $r['baggage'] : '';

        $rawDid = $r['driverId'] ?? $r['driver_id'] ?? null;
        $driverId = ($rawDid !== null && $rawDid !== '') ? (int) $rawDid : 0;
        $driver = null;
        if ($driverId > 0) {
            $phoneRaw = trim((string) ($r['driverPhone'] ?? ''));
            if ($phoneRaw !== '') {
                $driver = [
                    'id' => $driverId,
                    'name' => (string) ($r['rosterDriverName'] ?? $r['driverName'] ?? ''),
                    'phone' => $phoneRaw,
                ];
            }
        }
        $out['driver'] = $driver;
        unset($out['driverPhone'], $out['rosterDriverName'], $out['driverId'], $out['driver_id']);

        $rawOrgId = $r['organizationId'] ?? $r['organization_id'] ?? null;
        $orgId = ($rawOrgId !== null && $rawOrgId !== '') ? (int) $rawOrgId : 0;
        $orgName = trim((string) ($r['organizationName'] ?? $r['organization_name'] ?? ''));
        // Toujours exposer la société si organization_id est défini (JOIN sans nom si société supprimée).
        $out['organization'] = $orgId > 0
            ? [
                'id' => $orgId,
                'name' => $orgName !== '' ? $orgName : ('#' . $orgId),
            ]
            : null;
        unset($out['organizationId'], $out['organization_id'], $out['organizationName'], $out['organization_name']);

        return $out;
    }
}
