-- Idempotent: safe to re-run (API also ensures columns on boot).
-- docker compose exec -T mysql mysql -uroot -proot_secret taxi_dispatch < php/database/migration_005_reservation_children_baggage.sql

USE `taxi_dispatch`;

SET @db := DATABASE();

SET @exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'reservations' AND COLUMN_NAME = 'children_count'
);
SET @sql := IF(
  @exists = 0,
  'ALTER TABLE `reservations` ADD COLUMN `children_count` SMALLINT UNSIGNED NOT NULL DEFAULT 0 AFTER `passengers`',
  'SELECT 1 AS children_count_already_present'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'reservations' AND COLUMN_NAME = 'baggage'
);
SET @sql := IF(
  @exists = 0,
  'ALTER TABLE `reservations` ADD COLUMN `baggage` VARCHAR(255) NOT NULL DEFAULT \'\' AFTER `children_count`',
  'SELECT 1 AS baggage_already_present'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
