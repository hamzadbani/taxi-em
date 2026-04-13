-- Dispatch-wide settings (single row). Run on existing DBs:
-- docker compose exec -T mysql mysql -uroot -proot_secret taxi_dispatch < php/database/migration_004_dispatch_settings.sql

USE `taxi_dispatch`;

CREATE TABLE IF NOT EXISTS `dispatch_settings` (
  `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `reservation_reminder_minutes` INT UNSIGNED NOT NULL DEFAULT 60 COMMENT '0 = off; else notify N min before reservation start',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `dispatch_settings_singleton` CHECK (`id` = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `dispatch_settings` (`id`, `reservation_reminder_minutes`) VALUES (1, 60);
