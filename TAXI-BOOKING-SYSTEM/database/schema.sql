USE TaxiBookingDB;

-- 1. VEHICLE CATEGORY
CREATE TABLE VehicleCategory (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(50) NOT NULL UNIQUE,
    base_fare DECIMAL(10,2) NOT NULL,
    fare_per_km DECIMAL(10,2) NOT NULL,
    capacity INT NOT NULL,

    CHECK (base_fare >= 0),
    CHECK (fare_per_km >= 0),
    CHECK (capacity > 0)
);

-- 2. DRIVER
CREATE TABLE Driver (
    driver_id INT AUTO_INCREMENT PRIMARY KEY,
    driver_name VARCHAR(100) NOT NULL,
    phone VARCHAR(15) NOT NULL UNIQUE,
    license_number VARCHAR(30) NOT NULL UNIQUE,
    rating DECIMAL(3,2) DEFAULT 5.00,
    is_available BOOLEAN DEFAULT TRUE,
    locked_until DATETIME NULL,

    CHECK (rating BETWEEN 0 AND 5)
);

-- 3. RIDER
CREATE TABLE Rider (
    rider_id INT AUTO_INCREMENT PRIMARY KEY,
    rider_name VARCHAR(100) NOT NULL,
    phone VARCHAR(15) NOT NULL UNIQUE,
    email VARCHAR(100) UNIQUE
);

-- 4. RIDE
CREATE TABLE Ride (
    ride_id INT AUTO_INCREMENT PRIMARY KEY,
    rider_id INT NOT NULL,
    driver_id INT NULL,
    category_id INT NOT NULL,

    pickup_location VARCHAR(255) NOT NULL,
    drop_location VARCHAR(255) NOT NULL,

    pickup_latitude DECIMAL(10,7) NOT NULL,
    pickup_longitude DECIMAL(10,7) NOT NULL,
    drop_latitude DECIMAL(10,7) NOT NULL,
    drop_longitude DECIMAL(10,7) NOT NULL,

    distance_km DECIMAL(8,2) NOT NULL,
    estimated_duration_min INT NOT NULL,

    fare DECIMAL(10,2) NOT NULL,

    ride_status ENUM(
        'REQUESTED',
        'ASSIGNED',
        'IN_PROGRESS',
        'COMPLETED',
        'CANCELLED'
    ) DEFAULT 'REQUESTED',

    payment_mode ENUM(
        'CASH',
        'UPI',
        'CARD'
    ) NOT NULL,

    booking_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    start_time DATETIME NULL,
    completion_time DATETIME NULL,

    FOREIGN KEY (rider_id)
        REFERENCES Rider(rider_id),

    FOREIGN KEY (driver_id)
        REFERENCES Driver(driver_id),

    FOREIGN KEY (category_id)
        REFERENCES VehicleCategory(category_id),

    CHECK (distance_km > 0),
    CHECK (estimated_duration_min > 0),
    CHECK (fare >= 0)
);