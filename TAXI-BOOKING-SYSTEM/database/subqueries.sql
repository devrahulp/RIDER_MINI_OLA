SELECT
    d.driver_id,
    d.driver_name,
    SUM(r.fare) AS total_earnings
FROM Driver d
JOIN Ride r
    ON d.driver_id = r.driver_id
WHERE r.ride_status = 'COMPLETED'
GROUP BY d.driver_id, d.driver_name
HAVING SUM(r.fare) > (
    SELECT AVG(driver_earnings)
    FROM (
        SELECT SUM(fare) AS driver_earnings
        FROM Ride
        WHERE ride_status = 'COMPLETED'
        AND driver_id IS NOT NULL
        GROUP BY driver_id
    ) AS earnings
);




SELECT
    d.driver_id,
    d.driver_name
FROM Driver d
WHERE NOT EXISTS (
    SELECT 1
    FROM Ride r
    WHERE r.driver_id = d.driver_id
);



SELECT
    rd.rider_id,
    rd.rider_name
FROM Rider rd
WHERE NOT EXISTS (
    SELECT 1
    FROM Ride r
    WHERE r.rider_id = rd.rider_id
    AND r.ride_status = 'CANCELLED'
);



