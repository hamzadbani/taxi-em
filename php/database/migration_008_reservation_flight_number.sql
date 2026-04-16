-- Adds optional flight number to reservations
ALTER TABLE `reservations`
  ADD COLUMN `flight_number` VARCHAR(32) NOT NULL DEFAULT '' AFTER `dropoff_location`;

