-- Run once on existing DBs (API also runs ALTER idempotently on boot):
-- docker compose exec -T mysql mysql -uroot -proot_secret taxi_dispatch < php/database/migration_003_driver_photo.sql

USE `taxi_dispatch`;

ALTER TABLE `drivers`
  ADD COLUMN `photo_filename` VARCHAR(64) NULL DEFAULT NULL AFTER `notes`;
