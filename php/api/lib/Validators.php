<?php
declare(strict_types=1);

namespace EmTaxi\Api;

final class Validators
{
    private const STATUSES = ['planned', 'confirmed', 'cancelled'];

    public static function status(string $s): string
    {
        if (!in_array($s, self::STATUSES, true)) {
            Http::jsonError('Invalid status', 422, 'validation');
        }
        return $s;
    }

    public static function nonEmpty(string $v, string $field, int $max = 500): string
    {
        $t = trim($v);
        if ($t === '') {
            Http::jsonError("Field {$field} is required", 422, 'validation');
        }
        if (mb_strlen($t) > $max) {
            Http::jsonError("Field {$field} is too long", 422, 'validation');
        }
        return $t;
    }

    public static function datetime(string $v, string $field): string
    {
        $t = trim($v);
        try {
            $d = new \DateTimeImmutable($t);
        } catch (\Throwable) {
            Http::jsonError("Invalid datetime for {$field}", 422, 'validation');
        }
        return $d->format('Y-m-d H:i:s');
    }

    /** MySQL datetime string, or null when JSON null / empty / key omitted for optional end. */
    public static function datetimeOrNull(mixed $v, string $field): ?string
    {
        if ($v === null || $v === '') {
            return null;
        }
        if (!is_string($v)) {
            Http::jsonError("Invalid datetime for {$field}", 422, 'validation');
        }
        $t = trim($v);
        if ($t === '') {
            return null;
        }
        try {
            $d = new \DateTimeImmutable($t);
        } catch (\Throwable) {
            Http::jsonError("Invalid datetime for {$field}", 422, 'validation');
        }
        return $d->format('Y-m-d H:i:s');
    }

    public static function money(mixed $v): string
    {
        if (!is_numeric($v)) {
            Http::jsonError('Invalid price', 422, 'validation');
        }
        $n = (float) $v;
        if ($n < 0 || $n > 99999999.99) {
            Http::jsonError('Price out of range', 422, 'validation');
        }
        return number_format($n, 2, '.', '');
    }

    public static function passengers(mixed $v): int
    {
        $n = (int) $v;
        if ($n < 1 || $n > 50) {
            Http::jsonError('Passengers must be between 1 and 50', 422, 'validation');
        }
        return $n;
    }

    /** Optional: number of children (0–20). */
    public static function childrenCount(mixed $v): int
    {
        if ($v === null || $v === '') {
            return 0;
        }
        if (!is_numeric($v)) {
            Http::jsonError('childrenCount must be a number', 422, 'validation');
        }
        $n = (int) $v;
        if ($n < 0 || $n > 20) {
            Http::jsonError('childrenCount must be between 0 and 20', 422, 'validation');
        }
        return $n;
    }

    public static function emailAddr(string $v): string
    {
        $t = trim($v);
        if (mb_strlen($t) > 190) {
            Http::jsonError('Field email is too long', 422, 'validation');
        }
        if (filter_var($t, FILTER_VALIDATE_EMAIL) === false) {
            Http::jsonError('Invalid email', 422, 'validation');
        }
        return mb_strtolower($t);
    }

    /** Minutes before reservation start to remind (0 = disabled). Max 24 h. */
    public static function reminderMinutes(mixed $v): int
    {
        if (!is_numeric($v)) {
            Http::jsonError('reservationReminderMinutes must be a number', 422, 'validation');
        }
        $n = (int) $v;
        if ($n < 0 || $n > 1440) {
            Http::jsonError('reservationReminderMinutes must be between 0 and 1440', 422, 'validation');
        }
        return $n;
    }

    public static function ratingValue(mixed $v): string
    {
        if (!is_numeric($v)) {
            Http::jsonError('Invalid rating', 422, 'validation');
        }
        $n = (float) $v;
        if ($n < 0 || $n > 5) {
            Http::jsonError('Rating must be between 0 and 5', 422, 'validation');
        }
        return number_format($n, 2, '.', '');
    }

    public static function notesOptional(string $v): string
    {
        $t = trim($v);
        if (mb_strlen($t) > 500) {
            Http::jsonError('Field notes is too long', 422, 'validation');
        }
        return $t;
    }

    /** Trimmed single line; empty allowed (e.g. vehicle not filled yet). */
    public static function shortOptional(string $v, string $field, int $max): string
    {
        $t = trim($v);
        if (mb_strlen($t) > $max) {
            Http::jsonError("Field {$field} is too long", 422, 'validation');
        }
        return $t;
    }

    /** JSON null / omit / empty string → null; positive int → roster driver id. */
    public static function optionalDriverId(mixed $v): ?int
    {
        if ($v === null || $v === '') {
            return null;
        }
        if (is_int($v)) {
            $n = $v;
        } elseif (is_float($v)) {
            $n = (int) $v;
        } elseif (is_string($v)) {
            $t = trim($v);
            if ($t === '') {
                return null;
            }
            if (!ctype_digit($t)) {
                Http::jsonError('Invalid driverId', 422, 'validation');
            }
            $n = (int) $t;
        } elseif (is_numeric($v)) {
            $n = (int) $v;
        } else {
            Http::jsonError('Invalid driverId', 422, 'validation');
        }
        if ($n <= 0) {
            return null;
        }

        return $n;
    }

    /** JSON null / omit / "" → null; positive int → organization id. */
    public static function optionalOrganizationId(mixed $v): ?int
    {
        if ($v === null || $v === '') {
            return null;
        }
        if (is_int($v)) {
            $n = $v;
        } elseif (is_float($v)) {
            $n = (int) $v;
        } elseif (is_string($v)) {
            $t = trim($v);
            if ($t === '') {
                return null;
            }
            if (!ctype_digit($t)) {
                Http::jsonError('Invalid company id', 422, 'validation');
            }
            $n = (int) $t;
        } elseif (is_numeric($v)) {
            $n = (int) $v;
        } else {
            Http::jsonError('Invalid company id', 422, 'validation');
        }
        if ($n <= 0) {
            return null;
        }

        return $n;
    }

    /** Strict `Y-m-d` for report date ranges. */
    public static function dateYmd(string $v, string $field): string
    {
        $t = trim($v);
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $t)) {
            Http::jsonError("Field {$field} must be YYYY-MM-DD", 422, 'validation');
        }
        $d = \DateTimeImmutable::createFromFormat('!Y-m-d', $t);
        if ($d === false || $d->format('Y-m-d') !== $t) {
            Http::jsonError("Field {$field} is not a valid date", 422, 'validation');
        }

        return $t;
    }
}
