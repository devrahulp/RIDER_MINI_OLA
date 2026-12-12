USE TaxiBookingDB;

CREATE OR REPLACE VIEW vw_driver_earnings AS
SELECT
    d.driver_id,
    d.driver_name,
    COUNT(r.ride_id) AS total_completed_rides,
    COALESCE(SUM(r.fare), 0) AS total_earnings,
    COALESCE(AVG(r.fare), 0) AS average_fare
FROM Driver d
LEFT JOIN Ride r
    ON d.driver_id = r.driver_id
    AND r.ride_status = 'COMPLETED'
GROUP BY
    d.driver_id,
    d.driver_name;