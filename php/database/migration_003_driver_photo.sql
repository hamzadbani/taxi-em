-- Idempotent: safe to re-run on existing DBs (API also ensures column on boot).
-- docker compose exec -T mysql mysql -uroot -proot_secret taxi_dispatch < php/database/migration_003_driver_photo.sql

USE `taxi_dispatch`;

SET @db := DATABASE();
SET @exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'drivers' AND COLUMN_NAME = 'photo_filename'
);
SET @sql := IF(
  @exists = 0,
  'ALTER TABLE `drivers` ADD COLUMN `photo_filename` VARCHAR(64) NULL DEFAULT NULL AFTER `notes`',
  'SELECT 1 AS photo_column_already_present'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
