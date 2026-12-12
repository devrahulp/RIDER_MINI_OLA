USE TaxiBookingDB;

START TRANSACTION;

-- Lock an available driver
SELECT driver_id
FROM Driver
WHERE driver_id = 9
AND is_available = TRUE
AND (locked_until IS NULL OR locked_until <= NOW())
FOR UPDATE;

-- Assign the driver to a ride
UPDATE Ride
SET
    driver_id = 9,
    ride_status = 'ASSIGNED'
WHERE ride_id = 17
AND ride_status = 'REQUESTED';

-- Mark driver unavailable
UPDATE Driver
SET
    is_available = FALSE,
    locked_until = DATE_ADD(NOW(), INTERVAL 8 MINUTE)
WHERE driver_id = 9
AND is_available = TRUE;

COMMIT;


SELECT
    driver_id,
    driver_name,
    is_available,
    locked_until
FROM Driver
WHERE driver_id = 9;



SELECT
    ride_id,
    driver_id,
    ride_status
FROM Ride
WHERE ride_id = 17;

START TRANSACTION;

UPDATE Driver
SET is_available = FALSE
WHERE driver_id = 10;

ROLLBACK;