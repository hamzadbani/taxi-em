<?php
declare(strict_types=1);

namespace EmTaxi\Api;

use PDO;

/**
 * Ensures optional tables exist (idempotent). Fixes older DB volumes created before
 * `drivers` was added to init.sql — avoids HTML error pages that break JSON clients.
 */
final class Schema
{
    public static function ensureDriversTable(PDO $pdo): void
    {
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS `drivers` (
              `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
              `name` VARCHAR(190) NOT NULL,
              `phone` VARCHAR(64) NOT NULL,
              `vehicle` VARCHAR(190) NOT NULL DEFAULT \'\',
              `rating` DECIMAL(3,2) NOT NULL DEFAULT 0.00,
              `notes` VARCHAR(500) NOT NULL DEFAULT \'\',
              `photo_filename` VARCHAR(64) NULL DEFAULT NULL,
              `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
              PRIMARY KEY (`id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );
    }

    public static function ensureDriverPhotoColumn(PDO $pdo): void
    {
        $db = (string) $pdo->query('SELECT DATABASE()')->fetchColumn();
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?'
        );
        $stmt->execute([$db, 'drivers', 'photo_filename']);
        if ((int) $stmt->fetchColumn() === 0) {
            $pdo->exec(
                'ALTER TABLE `drivers` ADD COLUMN `photo_filename` VARCHAR(64) NULL DEFAULT NULL AFTER `notes`'
            );
        }
    }

    public static function ensureDispatchSettingsTable(PDO $pdo): void
    {
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS `dispatch_settings` (
              `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
              `reservation_reminder_minutes` INT UNSIGNED NOT NULL DEFAULT 60,
              `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
              PRIMARY KEY (`id`),
              CONSTRAINT `dispatch_settings_singleton` CHECK (`id` = 1)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );
        $pdo->exec(
            'INSERT IGNORE INTO `dispatch_settings` (`id`, `reservation_reminder_minutes`) VALUES (1, 60)'
        );
    }

    public static function ensureReservationExtraColumns(PDO $pdo): void
    {
        $db = (string) $pdo->query('SELECT DATABASE()')->fetchColumn();
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?'
        );
        $stmt->execute([$db, 'reservations', 'children_count']);
        if ((int) $stmt->fetchColumn() === 0) {
            $pdo->exec(
                'ALTER TABLE `reservations` ADD COLUMN `children_count` SMALLINT UNSIGNED NOT NULL DEFAULT 0 AFTER `passengers`'
            );
        }
        $stmt->execute([$db, 'reservations', 'baggage']);
        if ((int) $stmt->fetchColumn() === 0) {
            $pdo->exec(
                'ALTER TABLE `reservations` ADD COLUMN `baggage` VARCHAR(255) NOT NULL DEFAULT \'\' AFTER `children_count`'
            );
        }
        $stmt->execute([$db, 'reservations', 'driver_id']);
        if ((int) $stmt->fetchColumn() === 0) {
            $pdo->exec(
                'ALTER TABLE `reservations`
                 ADD COLUMN `driver_id` INT UNSIGNED NULL DEFAULT NULL AFTER `driver_name`,
                 ADD CONSTRAINT `reservations_driver_id_fk`
                   FOREIGN KEY (`driver_id`) REFERENCES `drivers` (`id`) ON DELETE SET NULL'
            );
        }

        $stmt->execute([$db, 'reservations', 'flight_number']);
        if ((int) $stmt->fetchColumn() === 0) {
            $pdo->exec(
                'ALTER TABLE `reservations` ADD COLUMN `flight_number` VARCHAR(32) NOT NULL DEFAULT \'\' AFTER `dropoff_location`'
            );
        }
    }

    /**
     * Older DBs (or partial migrations) may have `end_at` NOT NULL, which breaks POST /reservations
     * when the client omits `end`. Align with migration_006_reservation_end_nullable.sql.
     */
    public static function ensureReservationEndAtNullable(PDO $pdo): void
    {
        $db = (string) $pdo->query('SELECT DATABASE()')->fetchColumn();
        $stmt = $pdo->prepare(
            'SELECT IS_NULLABLE FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?'
        );
        $stmt->execute([$db, 'reservations', 'end_at']);
        $row = $stmt->fetch();
        if ($row === false) {
            $pdo->exec(
                'ALTER TABLE `reservations`
                 ADD COLUMN `end_at` DATETIME(3) NULL DEFAULT NULL COMMENT \'end\' AFTER `date`'
            );

            return;
        }
        if (($row['IS_NULLABLE'] ?? '') !== 'YES') {
            $pdo->exec(
                'ALTER TABLE `reservations` MODIFY `end_at` DATETIME(3) NULL DEFAULT NULL COMMENT \'end\''
            );
        }
    }

    public static function ensureOrganizationsTable(PDO $pdo): void
    {
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS `organizations` (
              `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
              `name` VARCHAR(190) NOT NULL,
              `notes` VARCHAR(500) NOT NULL DEFAULT \'\',
              `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
              PRIMARY KEY (`id`),
              KEY `organizations_name_idx` (`name`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );
    }

    /** Optional partner organization on reservations (NULL = own / EM Taxi). */
    public static function ensureReservationOrganizationId(PDO $pdo): void
    {
        self::ensureOrganizationsTable($pdo);
        $db = (string) $pdo->query('SELECT DATABASE()')->fetchColumn();
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?'
        );
        $stmt->execute([$db, 'reservations', 'organization_id']);
        if ((int) $stmt->fetchColumn() === 0) {
            $pdo->exec(
                'ALTER TABLE `reservations`
                 ADD COLUMN `organization_id` INT UNSIGNED NULL DEFAULT NULL AFTER `driver_id`'
            );
        }
        $fk = $pdo->prepare(
            'SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
             WHERE CONSTRAINT_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_NAME = ?'
        );
        $fk->execute([$db, 'reservations', 'reservations_organization_id_fk']);
        if ((int) $fk->fetchColumn() === 0) {
            $pdo->exec(
                'ALTER TABLE `reservations`
                 ADD CONSTRAINT `reservations_organization_id_fk`
                   FOREIGN KEY (`organization_id`) REFERENCES `organizations` (`id`) ON DELETE SET NULL'
            );
        }
    }
}
