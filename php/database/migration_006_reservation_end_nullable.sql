-- Allow reservations without an explicit end time (matches optional UI).
-- docker compose exec -T mysql mysql -uroot -proot_secret taxi_dispatch < php/database/migration_006_reservation_end_nullable.sql

USE `taxi_dispatch`;

SET @db := DATABASE();

SET @sql := (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'reservations' AND COLUMN_NAME = 'end_at'
        AND IS_NULLABLE = 'YES'
    ),
    'SELECT 1 AS end_at_already_nullable',
    'ALTER TABLE `reservations` MODIFY `end_at` DATETIME(3) NULL DEFAULT NULL COMMENT \'end\''
  )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
