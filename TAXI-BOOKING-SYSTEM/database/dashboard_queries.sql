USE TaxiBookingDB;

-- 1. Admin totals
SELECT (SELECT COUNT(*) FROM Rider) AS total_riders,
       (SELECT COUNT(*) FROM Driver) AS total_drivers,
       (SELECT COUNT(*) FROM Ride) AS total_rides;

-- 2. Ride counts by status
SELECT ride_status, COUNT(*) AS ride_count
FROM Ride GROUP BY ride_status ORDER BY ride_status;

-- 3. Completed revenue
SELECT COALESCE(SUM(fare), 0) AS completed_revenue
FROM Ride WHERE ride_status = 'COMPLETED';

-- 4. Recent rides
SELECT r.ride_id, r.ride_status, r.pickup_location, r.drop_location, r.fare,
       rd.rider_name, d.driver_name, r.booking_time
FROM Ride r JOIN Rider rd ON rd.rider_id = r.rider_id
LEFT JOIN Driver d ON d.driver_id = r.driver_id
ORDER BY r.booking_time DESC LIMIT 20;

-- 5. Selected rider's ride history (set @rider_id first)
SET @rider_id = 1;
SELECT ride_id, pickup_location, drop_location, ride_status, fare, booking_time, completion_time
FROM Ride WHERE rider_id = @rider_id ORDER BY booking_time DESC;

-- 6. Selected driver's assigned and active rides (set @driver_id first)
SET @driver_id = 1;
SELECT ride_id, rider_id, pickup_location, drop_location, ride_status, fare, booking_time
FROM Ride WHERE driver_id = @driver_id AND ride_status IN ('ASSIGNED', 'IN_PROGRESS')
ORDER BY booking_time DESC;

-- 7. Driver availability and lock status
SELECT driver_id, driver_name, rating, is_available, locked_until
FROM Driver ORDER BY rating DESC;

-- 8. Driver earnings through the existing view
SELECT driver_id, driver_name, total_completed_rides, total_earnings, average_fare
FROM vw_driver_earnings ORDER BY total_earnings DESC;

-- 9. Vehicle fare schedule
SELECT category_id, category_name, base_fare, fare_per_km, capacity
FROM VehicleCategory ORDER BY base_fare;

-- 10. Ride payment breakdown
SELECT payment_mode, COUNT(*) AS ride_count, COALESCE(SUM(fare), 0) AS booked_value
FROM Ride GROUP BY payment_mode ORDER BY payment_mode;
