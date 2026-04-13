<?php
declare(strict_types=1);

namespace EmTaxi\Api;

use PDO;

final class SettingsRepository
{
    public function __construct(private readonly PDO $db) {}

    /** @return array{reservation_reminder_minutes: int} */
    public function getDispatchRow(): array
    {
        $stmt = $this->db->query(
            'SELECT reservation_reminder_minutes FROM dispatch_settings WHERE id = 1 LIMIT 1'
        );
        $row = $stmt->fetch();
        if ($row === false) {
            $this->db->exec(
                'INSERT IGNORE INTO dispatch_settings (id, reservation_reminder_minutes) VALUES (1, 60)'
            );
            return ['reservation_reminder_minutes' => 60];
        }
        return ['reservation_reminder_minutes' => (int) $row['reservation_reminder_minutes']];
    }

    public function setReservationReminderMinutes(int $minutes): void
    {
        $stmt = $this->db->prepare(
            'UPDATE dispatch_settings SET reservation_reminder_minutes = ? WHERE id = 1'
        );
        $stmt->execute([$minutes]);
    }
}
