-- Optional demo data: inserts only while tables are still empty (won’t touch existing prod rows).
-- Run manually or via workflow input `include_seed` after migrations.

USE `taxi_dispatch`;

INSERT INTO `drivers` (`name`, `phone`, `vehicle`, `rating`, `notes`)
SELECT 'Youssef El Idrissi', '+212 6 10 20 30 40', 'Mercedes Vito · 48-T-901', 4.90, 'Démo'
FROM DUAL
WHERE (SELECT COUNT(*) FROM `drivers`) = 0;

INSERT INTO `drivers` (`name`, `phone`, `vehicle`, `rating`, `notes`)
SELECT 'Omar Tazi', '+212 6 20 30 40 50', 'Toyota Prius+ · 12-A-772', 4.80, 'Démo'
FROM DUAL
WHERE (SELECT COUNT(*) FROM `drivers`) = 1;

INSERT INTO `drivers` (`name`, `phone`, `vehicle`, `rating`, `notes`)
SELECT 'Karim Bennis', '+212 6 30 40 50 60', 'Skoda Octavia · 55-B-204', 4.85, 'Démo'
FROM DUAL
WHERE (SELECT COUNT(*) FROM `drivers`) = 2;

INSERT INTO `reservations` (
  `client_name`, `phone`, `pickup_location`, `dropoff_location`,
  `date`, `end_at`, `status`, `price`, `passengers`, `driver_name`
)
SELECT
  'Client démo',
  '+212 6 12 34 56 78',
  'Point A (démo)',
  'Point B (démo)',
  DATE_ADD(NOW(), INTERVAL 1 DAY),
  DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 90 MINUTE,
  'planned',
  150.00,
  2,
  'Non assigné'
FROM DUAL
WHERE (SELECT COUNT(*) FROM `reservations`) = 0;
