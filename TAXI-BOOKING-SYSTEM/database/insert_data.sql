USE TaxiBookingDB;

-- Development seed data aligned with database/schema.sql.
-- Add Auto and Premium only after their approved fare rates are available.
INSERT INTO VehicleCategory (category_name, base_fare, fare_per_km, capacity) VALUES
    ('Mini', 50.00, 12.00, 4),
    ('Sedan', 80.00, 18.00, 4),
    ('SUV', 120.00, 25.00, 6)
ON DUPLICATE KEY UPDATE
    base_fare = VALUES(base_fare),
    fare_per_km = VALUES(fare_per_km),
    capacity = VALUES(capacity);

INSERT INTO Driver (driver_name, phone, license_number, rating, is_available) VALUES
    ('Arjun Kumar', '9876501001', 'KA-TMK-DR-1001', 4.70, TRUE),
    ('Priya Sharma', '9876501002', 'KA-TMK-DR-1002', 4.90, TRUE),
    ('Rahul Singh', '9876501003', 'KA-TMK-DR-1003', 4.60, TRUE)
ON DUPLICATE KEY UPDATE
    driver_name = VALUES(driver_name),
    rating = VALUES(rating);

INSERT INTO Rider (rider_name, phone, email) VALUES
    ('Nisha Rao', '9876543210', 'nisha@example.com'),
    ('Vikram Patel', '9876543211', 'vikram@example.com')
ON DUPLICATE KEY UPDATE
    rider_name = VALUES(rider_name),
    email = VALUES(email);
