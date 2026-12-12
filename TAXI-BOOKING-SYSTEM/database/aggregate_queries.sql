SELECT
    d.driver_id,
    d.driver_name,
    SUM(r.fare) AS total_earnings
FROM Driver d
JOIN Ride r
    ON d.driver_id = r.driver_id
WHERE r.ride_status = 'COMPLETED'
GROUP BY d.driver_id, d.driver_name
ORDER BY total_earnings DESC;



SELECT
    d.driver_id,
    d.driver_name,
    COUNT(r.ride_id) AS completed_rides
FROM Driver d
JOIN Ride r
    ON d.driver_id = r.driver_id
WHERE r.ride_status = 'COMPLETED'
GROUP BY d.driver_id, d.driver_name
HAVING COUNT(r.ride_id) > 3;



SELECT
    payment_mode,
    COUNT(*) AS total_rides
FROM Ride
GROUP BY payment_mode;


SELECT
    COUNT(*) AS total_completed_rides
FROM Ride
WHERE ride_status = 'COMPLETED';


SELECT
    AVG(fare) AS average_ride_fare
FROM Ride
WHERE ride_status = 'COMPLETED';


SELECT
    SUM(fare) AS total_revenue
FROM Ride
WHERE ride_status = 'COMPLETED';