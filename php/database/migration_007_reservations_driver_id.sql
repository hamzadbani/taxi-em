-- Links a reservation to roster `drivers` for WhatsApp (driver phone) and API `driver` object.
ALTER TABLE `reservations`
  ADD COLUMN `driver_id` INT UNSIGNED NULL DEFAULT NULL AFTER `driver_name`,
  ADD CONSTRAINT `reservations_driver_id_fk`
    FOREIGN KEY (`driver_id`) REFERENCES `drivers` (`id`) ON DELETE SET NULL;
