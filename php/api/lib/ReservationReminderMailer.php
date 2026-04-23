<?php
declare(strict_types=1);

namespace EmTaxi\Api;

use PDO;
use PDOException;

/**
 * One plain-text reminder email per (reservation, reminder_minutes), when pickup is still in the future.
 */
final class ReservationReminderMailer
{
    public static function ensureLogTable(PDO $pdo): void
    {
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS `reservation_reminder_email_sent` (
              `reservation_id` INT UNSIGNED NOT NULL,
              `reminder_minutes` INT UNSIGNED NOT NULL,
              `sent_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (`reservation_id`, `reminder_minutes`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );
    }

    /**
     * @param array<string, mixed> $reservation Row from ReservationRepository::find (camelCase keys)
     * @return array{sent: bool, skipped?: string}
     */
    public static function sendIfDue(
        PDO $pdo,
        int $reservationId,
        array $reservation,
        int $reminderMinutes,
        string $recipientEmail
    ): array {
        self::ensureLogTable($pdo);

        if ($reminderMinutes <= 0) {
            return ['sent' => false, 'skipped' => 'disabled'];
        }
        if (($reservation['status'] ?? '') === 'cancelled') {
            return ['sent' => false, 'skipped' => 'cancelled'];
        }

        $startSec = strtotime((string) ($reservation['date'] ?? ''));
        if ($startSec === false) {
            return ['sent' => false, 'skipped' => 'bad_date'];
        }

        $now = time();
        $notifyAt = $startSec - $reminderMinutes * 60;
        if ($now < $notifyAt || $now >= $startSec) {
            return ['sent' => false, 'skipped' => 'outside_window'];
        }

        $ins = $pdo->prepare(
            'INSERT INTO `reservation_reminder_email_sent` (`reservation_id`, `reminder_minutes`) VALUES (?, ?)'
        );
        try {
            $ins->execute([$reservationId, $reminderMinutes]);
        } catch (PDOException $e) {
            $sqlState = $e->errorInfo[0] ?? '';
            if ($sqlState === '23000' || str_contains((string) $e->getMessage(), 'Duplicate')) {
                return ['sent' => false, 'skipped' => 'already_sent'];
            }
            throw $e;
        }

        $when = (new \DateTimeImmutable('@' . $startSec))->setTimezone(new \DateTimeZone(date_default_timezone_get()));
        $whenStr = $when->format('Y-m-d H:i');

        $client = (string) ($reservation['clientName'] ?? '');
        $pickup = (string) ($reservation['pickupLocation'] ?? '');
        $drop = (string) ($reservation['dropoffLocation'] ?? '');
        $phone = (string) ($reservation['phone'] ?? '');
        $driver = (string) ($reservation['driverName'] ?? '');
        $orgId = (int) ($reservation['organizationId'] ?? 0);
        $orgName = trim((string) ($reservation['organizationName'] ?? ''));

        $body = "Rappel réservation — EM Taxi (tableau de bord)\n\n";
        if ($orgId > 0) {
            $body .= "Courses partenaires\n";
            $body .= $orgName !== '' ? ('Société : ' . $orgName . "\n") : ('Société : (n°' . $orgId . ")\n");
            $body .= "\n";
        }
        $body .= "Client : {$client}\n";
        $body .= "Départ : {$whenStr}\n";
        $body .= "Trajet : {$pickup} → {$drop}\n";
        $body .= "Chauffeur : {$driver}\n";
        $body .= "Tél. client : {$phone}\n";
        $children = (int) ($reservation['childrenCount'] ?? 0);
        if ($children > 0) {
            $body .= 'Enfants : ' . $children . "\n";
        }
        $bag = trim((string) ($reservation['baggage'] ?? ''));
        if ($bag !== '') {
            $body .= 'Bagages : ' . $bag . "\n";
        }
        $body .= "Statut : " . (string) ($reservation['status'] ?? '') . "\n\n";
        $body .= "—\n";
        $body .= "E-mail envoyé automatiquement (rappel configuré à {$reminderMinutes} min avant le départ).\n";

        $from = 'no-reply@em-taxi.ma';
        $subject = 'Rappel réservation EM Taxi — ' . $client;
        $headers = "From: EM Taxi Dashboard <{$from}>\r\n";
        $headers .= 'MIME-Version: 1.0' . "\r\n";
        $headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
        $headers .= 'X-Mailer: PHP/' . phpversion() . "\r\n";

        $ok = @mail($recipientEmail, $subject, $body, $headers);
        if (!$ok) {
            $del = $pdo->prepare(
                'DELETE FROM `reservation_reminder_email_sent` WHERE `reservation_id` = ? AND `reminder_minutes` = ?'
            );
            $del->execute([$reservationId, $reminderMinutes]);

            return ['sent' => false, 'skipped' => 'mail_failed'];
        }

        return ['sent' => true];
    }
}
