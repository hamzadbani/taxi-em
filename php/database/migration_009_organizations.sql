-- Partner organizations (sociétés) + optional link on reservations
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `organizations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(190) NOT NULL,
  `notes` VARCHAR(500) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `organizations_name_idx` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @db := DATABASE();
SET @stmt := (
  SELECT IF(
    (SELECT COUNT(*) FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'reservations' AND COLUMN_NAME = 'organization_id') = 0,
    'ALTER TABLE `reservations` ADD COLUMN `organization_id` INT UNSIGNED NULL DEFAULT NULL AFTER `driver_id`',
    'SELECT 1'
  )
);
PREPARE _m FROM @stmt;
EXECUTE _m;
DEALLOCATE PREPARE _m;

SET @stmt := (
  SELECT IF(
    (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA = @db AND TABLE_NAME = 'reservations' AND CONSTRAINT_NAME = 'reservations_organization_id_fk') = 0,
    'ALTER TABLE `reservations` ADD CONSTRAINT `reservations_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organizations` (`id`) ON DELETE SET NULL',
    'SELECT 1'
  )
);
PREPARE _m FROM @stmt;
EXECUTE _m;
DEALLOCATE PREPARE _m;
