<?php
declare(strict_types=1);

namespace EmTaxi\Api;

/**
 * Sends a WhatsApp Cloud API text message when a reservation is created.
 *
 * Env (set in php/api/.env or server environment):
 *   WHATSAPP_CLOUD_ACCESS_TOKEN or WHATSAPP_BUSINESS_TOKEN — permanent / system user token
 *   WHATSAPP_CLOUD_PHONE_NUMBER_ID or WHATSAPP_PHONE_NUMBER_ID — Meta "Phone number ID"
 *   WHATSAPP_NOTIFY_TO — extra recipient(s), digits only with country code, comma-separated (e.g. 212762728706).
 *     When the reservation is linked to a roster driver (`driver_id`), that driver's phone is merged in (deduped).
 * Optional:
 *   WHATSAPP_GRAPH_VERSION — default v25.0
 *   WHATSAPP_NOTIFY_ENABLED — set to 0 to disable without removing secrets
 */
final class WhatsAppReservationNotifier
{
    /** @param array<string, mixed> $r Reservation row with camelCase keys (repository / Dto shape) */
    public static function notifyCreated(array $r): void
    {
        if (trim((string) (getenv('WHATSAPP_NOTIFY_ENABLED') ?: '')) === '0') {
            return;
        }

        $token = self::accessToken();
        $phoneId = self::phoneNumberId();
        $recipients = self::recipientsMerged($r);
        if ($token === '' || $phoneId === '' || $recipients === []) {
            return;
        }

        $body = self::truncateUtf8(self::composeBody($r), 4090);
        $version = self::graphVersion();
        $url = sprintf(
            'https://graph.facebook.com/%s/%s/messages',
            rawurlencode($version),
            rawurlencode($phoneId)
        );

        foreach ($recipients as $to) {
            $res = self::postJson($url, $token, [
                'messaging_product' => 'whatsapp',
                'recipient_type' => 'individual',
                'to' => $to,
                'type' => 'text',
                'text' => [
                    'preview_url' => false,
                    'body' => $body,
                ],
            ]);
            if ($res['curl_error'] !== '') {
                error_log('WhatsAppReservationNotifier curl: ' . $res['curl_error']);
            } elseif ($res['http'] < 200 || $res['http'] >= 300) {
                error_log('WhatsAppReservationNotifier HTTP ' . $res['http'] . ' body: ' . substr($res['body'], 0, 800));
            }
        }
    }

    /**
     * Send a plain text test (CLI / manual check). Ignores WHATSAPP_NOTIFY_ENABLED.
     *
     * @return list<array{to:string, http:int, body:string, curl_error:string}>
     */
    public static function sendTestText(string $text = 'EM Taxi — test API'): array
    {
        $token = self::accessToken();
        $phoneId = self::phoneNumberId();
        $recipients = self::recipients();
        $out = [];
        if ($token === '' || $phoneId === '' || $recipients === []) {
            return [];
        }
        $text = self::truncateUtf8(trim($text) !== '' ? $text : 'EM Taxi — test API', 4090);
        $version = self::graphVersion();
        $url = sprintf(
            'https://graph.facebook.com/%s/%s/messages',
            rawurlencode($version),
            rawurlencode($phoneId)
        );
        foreach ($recipients as $to) {
            $res = self::postJson($url, $token, [
                'messaging_product' => 'whatsapp',
                'recipient_type' => 'individual',
                'to' => $to,
                'type' => 'text',
                'text' => [
                    'preview_url' => false,
                    'body' => $text,
                ],
            ]);
            $out[] = [
                'to' => $to,
                'http' => $res['http'],
                'body' => $res['body'],
                'curl_error' => $res['curl_error'],
            ];
        }

        return $out;
    }

    private static function accessToken(): string
    {
        $t = getenv('WHATSAPP_CLOUD_ACCESS_TOKEN') ?: getenv('WHATSAPP_BUSINESS_TOKEN');

        return trim((string) $t);
    }

    private static function phoneNumberId(): string
    {
        $id = getenv('WHATSAPP_CLOUD_PHONE_NUMBER_ID') ?: getenv('WHATSAPP_PHONE_NUMBER_ID');

        return trim((string) $id);
    }

    /** @return list<string> E.164 digits only, no + */
    private static function recipientsFromEnv(): array
    {
        $raw = (string) (getenv('WHATSAPP_NOTIFY_TO') ?: getenv('WHATSAPP_ADMIN_NUMBER') ?: '');
        $raw = str_replace(["\t", ' '], '', $raw);
        if ($raw === '') {
            return [];
        }
        $parts = preg_split('/[,;]+/', $raw) ?: [];
        $out = [];
        foreach ($parts as $p) {
            $p = trim((string) $p);
            if ($p === '') {
                continue;
            }
            $d = preg_replace('/\D+/', '', $p) ?? '';
            if ($d !== '' && strlen($d) >= 10 && strlen($d) <= 15) {
                $out[] = $d;
            }
        }

        return array_values(array_unique($out));
    }

    /** @param array<string, mixed> $r */
    private static function recipientsMerged(array $r): array
    {
        $out = self::recipientsFromEnv();
        $dp = self::digitsPhoneFromDriverRow($r);
        if ($dp !== null) {
            $out[] = $dp;
        }

        return array_values(array_unique($out));
    }

    /** @param array<string, mixed> $r */
    private static function digitsPhoneFromDriverRow(array $r): ?string
    {
        $raw = trim((string) ($r['driverPhone'] ?? ''));
        if ($raw === '') {
            return null;
        }
        $d = preg_replace('/\D+/', '', $raw) ?? '';
        if ($d === '' || strlen($d) < 10 || strlen($d) > 15) {
            return null;
        }

        return $d;
    }

    /** @return list<string> */
    private static function recipients(): array
    {
        return self::recipientsFromEnv();
    }

    private static function graphVersion(): string
    {
        $v = trim((string) (getenv('WHATSAPP_GRAPH_VERSION') ?: 'v25.0'));
        $v = preg_replace('/[^0-9.]/', '', $v) ?? '';
        if ($v === '') {
            return 'v25.0';
        }

        return str_starts_with($v, 'v') ? $v : 'v' . $v;
    }

    /** @param array<string, mixed> $r */
    private static function composeBody(array $r): string
    {
        $id = (int) ($r['id'] ?? 0);
        $lines = [
            '🔔 Nouvelle réservation #' . $id,
            '',
            'Client: ' . self::oneLine((string) ($r['clientName'] ?? '')),
            'Tél: ' . self::oneLine((string) ($r['phone'] ?? '')),
            'Départ: ' . self::oneLine((string) ($r['pickupLocation'] ?? '')),
            'Destination: ' . self::oneLine((string) ($r['dropoffLocation'] ?? '')),
            'Date/heure: ' . self::fmtWhen((string) ($r['date'] ?? '')),
        ];
        $flight = trim((string) ($r['flightNumber'] ?? ''));
        if ($flight !== '') {
            $lines[] = 'Vol: ' . self::oneLine($flight);
        }
        $end = (string) ($r['end'] ?? '');
        if ($end !== '') {
            $lines[] = 'Fin: ' . self::fmtWhen($end);
        }
        $lines[] = 'Statut: ' . self::oneLine((string) ($r['status'] ?? ''));
        $orgId = (int) ($r['organizationId'] ?? $r['organization_id'] ?? 0);
        $orgName = trim((string) ($r['organizationName'] ?? ''));
        if ($orgId > 0) {
            $lines[] = '📋 Courses partenaires';
            $lines[] = $orgName !== ''
                ? ('Société: ' . self::oneLine($orgName))
                : ('Société: (n°' . $orgId . ')');
        }
        $lines[] = 'Chauffeur: ' . self::oneLine((string) ($r['driverName'] ?? ''));
        $lines[] = 'Passagers: ' . (string) (int) ($r['passengers'] ?? 1);
        $ch = (int) ($r['childrenCount'] ?? 0);
        if ($ch > 0) {
            $lines[] = 'Enfants: ' . $ch;
        }
        $bag = trim((string) ($r['baggage'] ?? ''));
        if ($bag !== '') {
            $lines[] = 'Bagages: ' . self::oneLine($bag);
        }
        $lines[] = 'Prix: ' . self::fmtMoney($r['price'] ?? 0) . ' MAD';
        $lines[] = '';
        $lines[] = '— EM Taxi (tableau de bord / site)';

        return implode("\n", $lines);
    }

    private static function oneLine(string $s): string
    {
        $s = str_replace(["\r\n", "\r", "\n"], ' · ', trim($s));

        return $s === '' ? '—' : $s;
    }

    private static function fmtWhen(string $raw): string
    {
        $raw = trim($raw);
        if ($raw === '') {
            return '—';
        }
        try {
            $d = new \DateTimeImmutable($raw);

            return $d->format('d/m/Y H:i');
        } catch (\Throwable) {
            return $raw;
        }
    }

    private static function fmtMoney(mixed $v): string
    {
        $n = is_numeric($v) ? (float) $v : 0.0;

        return number_format($n, 2, '.', ' ');
    }

    private static function truncateUtf8(string $s, int $maxLen): string
    {
        if (function_exists('mb_strlen') && function_exists('mb_substr')) {
            if (mb_strlen($s, 'UTF-8') <= $maxLen) {
                return $s;
            }

            return mb_substr($s, 0, $maxLen, 'UTF-8');
        }

        return strlen($s) <= $maxLen ? $s : substr($s, 0, $maxLen);
    }

    /**
     * @param array<string, mixed> $payload
     * @return array{http:int, body:string, curl_error:string}
     */
    private static function postJson(string $url, string $token, array $payload): array
    {
        $json = json_encode($payload, JSON_UNESCAPED_UNICODE);
        if ($json === false) {
            error_log('WhatsAppReservationNotifier: json_encode failed');

            return ['http' => 0, 'body' => '', 'curl_error' => 'json_encode failed'];
        }

        if (function_exists('curl_init')) {
            $ch = curl_init($url);
            if ($ch === false) {
                return ['http' => 0, 'body' => '', 'curl_error' => 'curl_init failed'];
            }
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_HTTPHEADER => [
                    'Authorization: Bearer ' . $token,
                    'Content-Type: application/json',
                ],
                CURLOPT_POSTFIELDS => $json,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 18,
            ]);
            $resp = curl_exec($ch);
            $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $err = curl_error($ch);
            curl_close($ch);

            return [
                'http' => $code,
                'body' => is_string($resp) ? $resp : '',
                'curl_error' => $err,
            ];
        }

        $ctx = stream_context_create([
            'http' => [
                'method' => 'POST',
                'header' => "Authorization: Bearer {$token}\r\nContent-Type: application/json\r\n",
                'content' => $json,
                'timeout' => 18,
            ],
        ]);
        $resp = @file_get_contents($url, false, $ctx);
        if ($resp === false) {
            return ['http' => 0, 'body' => '', 'curl_error' => 'file_get_contents failed'];
        }

        return ['http' => 200, 'body' => (string) $resp, 'curl_error' => ''];
    }
}
