SELECT
    driver_id,
    driver_name,
    phone,
    rating
FROM Driver
WHERE is_available = TRUE
ORDER BY rating DESC;


SELECT
    r.ride_id,
    r.distance_km,
    v.category_name,
    v.base_fare,
    v.fare_per_km,
    (v.base_fare + r.distance_km * v.fare_per_km) AS calculated_fare
FROM Ride r
JOIN VehicleCategory v
    ON r.category_id = v.category_id;




SELECT
    r.ride_id,
    rd.rider_name,
    d.driver_name,
    v.category_name,
    r.pickup_location,
    r.drop_location,
    r.distance_km,
    r.fare,
    r.payment_mode,
    r.ride_status,
    r.booking_time,
    r.completion_time
FROM Ride r
JOIN Rider rd
    ON r.rider_id = rd.rider_id
LEFT JOIN Driver d
    ON r.driver_id = d.driver_id
JOIN VehicleCategory v
    ON r.category_id = v.category_id;



SELECT
    rd.rider_name,
    r.ride_id,
    r.pickup_location,
    r.drop_location,
    r.fare,
    r.ride_status
FROM Rider rd
JOIN Ride r
    ON rd.rider_id = r.rider_id
ORDER BY rd.rider_id;