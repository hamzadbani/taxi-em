-- Run once on existing DBs: docker compose exec -T mysql mysql -uroot -proot_secret taxi_dispatch < php/database/migration_002_drivers.sql

USE `taxi_dispatch`;

CREATE TABLE IF NOT EXISTS `drivers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(190) NOT NULL,
  `phone` VARCHAR(64) NOT NULL,
  `vehicle` VARCHAR(190) NOT NULL DEFAULT '',
  `rating` DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  `notes` VARCHAR(500) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
