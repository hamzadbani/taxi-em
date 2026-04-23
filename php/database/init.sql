-- MySQL 8 · UTF8MB4 (Docker: DB already created from MYSQL_DATABASE)
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

USE `taxi_dispatch`;

DROP TABLE IF EXISTS `reservation_reminder_email_sent`;
DROP TABLE IF EXISTS `reservations`;
DROP TABLE IF EXISTS `organizations`;
DROP TABLE IF EXISTS `drivers`;
DROP TABLE IF EXISTS `dispatch_settings`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(190) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` VARCHAR(32) NOT NULL DEFAULT 'admin',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `drivers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(190) NOT NULL,
  `phone` VARCHAR(64) NOT NULL,
  `vehicle` VARCHAR(190) NOT NULL DEFAULT '',
  `rating` DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  `notes` VARCHAR(500) NOT NULL DEFAULT '',
  `photo_filename` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `organizations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(190) NOT NULL,
  `notes` VARCHAR(500) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `organizations_name_idx` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `reservations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_name` VARCHAR(190) NOT NULL,
  `phone` VARCHAR(64) NOT NULL,
  `pickup_location` VARCHAR(500) NOT NULL,
  `dropoff_location` VARCHAR(500) NOT NULL,
  `flight_number` VARCHAR(32) NOT NULL DEFAULT '',
  `date` DATETIME(3) NOT NULL COMMENT 'start',
  `end_at` DATETIME(3) NULL DEFAULT NULL COMMENT 'end',
  `status` ENUM('planned','confirmed','cancelled') NOT NULL DEFAULT 'planned',
  `price` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `passengers` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  `children_count` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `baggage` VARCHAR(255) NOT NULL DEFAULT '',
  `driver_name` VARCHAR(190) NOT NULL DEFAULT 'Non assigné',
  `driver_id` INT UNSIGNED NULL DEFAULT NULL,
  `organization_id` INT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `reservations_date_idx` (`date`),
  CONSTRAINT `reservations_driver_id_fk`
    FOREIGN KEY (`driver_id`) REFERENCES `drivers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `reservations_organization_id_fk`
    FOREIGN KEY (`organization_id`) REFERENCES `organizations` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `dispatch_settings` (
  `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `reservation_reminder_minutes` INT UNSIGNED NOT NULL DEFAULT 60 COMMENT '0 = off; else notify N min before reservation start',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `dispatch_settings_singleton` CHECK (`id` = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `dispatch_settings` (`id`, `reservation_reminder_minutes`) VALUES (1, 60);

-- Admin: match marketing `.env` (VITE_FACTURE_LOGIN_EMAIL / VITE_FACTURE_LOGIN_PASSWORD) for local dev
INSERT INTO `users` (`email`, `password`, `role`) VALUES
(
  'em.taxi.maroc@gmail.com',
  '$2y$10$60ruR78WIA.TbGmPml4PX.Hxf60wPKdUCexoPu1db3mTAS89v33wy',
  'admin'
);

INSERT INTO `drivers` (`name`, `phone`, `vehicle`, `rating`, `notes`) VALUES
('Youssef El Idrissi', '+212 6 10 20 30 40', 'Mercedes Vito · 48-T-901', 4.90, 'Morning · airport'),
('Omar Tazi', '+212 6 20 30 40 50', 'Toyota Prius+ · 12-A-772', 4.80, 'Split · city + CMN'),
('Karim Bennis', '+212 6 30 40 50 60', 'Skoda Octavia · 55-B-204', 4.85, 'Long distance · Rabat line');

INSERT INTO `reservations` (
  `client_name`, `phone`, `pickup_location`, `dropoff_location`,
  `date`, `end_at`, `status`, `price`, `passengers`, `driver_name`
) VALUES
(
  'Youssef Benali',
  '+212 6 12 34 56 78',
  'Gare Casa-Voyageurs',
  'Aéroport Mohammed V',
  DATE_ADD(CURDATE(), INTERVAL 1 DAY) + INTERVAL 8 HOUR,
  DATE_ADD(CURDATE(), INTERVAL 1 DAY) + INTERVAL 9 HOUR + INTERVAL 30 MINUTE,
  'confirmed',
  350.00,
  2,
  'Hassan Amrani'
),
(
  'Claire Dubois',
  '+33 6 11 22 33 44',
  'Hôtel Kenzi Tower, Casablanca',
  'Boulevard de la Corniche, Ain Diab',
  DATE_ADD(CURDATE(), INTERVAL 2 DAY) + INTERVAL 14 HOUR,
  DATE_ADD(CURDATE(), INTERVAL 2 DAY) + INTERVAL 15 HOUR,
  'planned',
  180.00,
  1,
  'Non assigné'
),
(
  'Omar Tazi',
  '+212 6 98 76 54 32',
  'Quartier Maarif',
  'Centre-ville Rabat',
  DATE_ADD(CURDATE(), INTERVAL 3 DAY) + INTERVAL 10 HOUR,
  DATE_ADD(CURDATE(), INTERVAL 3 DAY) + INTERVAL 12 HOUR,
  'planned',
  1200.00,
  4,
  'Karim El Idrissi'
),
(
  'Sanae El Mansouri',
  '+212 6 55 44 33 22',
  'Clinique Les Iris',
  'Domicile — Hay Riad',
  DATE_SUB(CURDATE(), INTERVAL 1 DAY) + INTERVAL 17 HOUR,
  DATE_SUB(CURDATE(), INTERVAL 1 DAY) + INTERVAL 17 HOUR + INTERVAL 45 MINUTE,
  'cancelled',
  90.00,
  1,
  'Non assigné'
);

CREATE TABLE `reservation_reminder_email_sent` (
  `reservation_id` INT UNSIGNED NOT NULL,
  `reminder_minutes` INT UNSIGNED NOT NULL,
  `sent_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`reservation_id`, `reminder_minutes`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
