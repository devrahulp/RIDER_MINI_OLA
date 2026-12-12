
from database.db import get_db_connection


def assign_driver(ride_id):

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        connection.start_transaction()

        cursor = connection.cursor(dictionary=True)

        # 1. Lock the requested ride
        cursor.execute("""
            SELECT ride_id, estimated_duration_min, ride_status
            FROM Ride
            WHERE ride_id = %s
            FOR UPDATE
        """, (ride_id,))

        ride = cursor.fetchone()

        if not ride:
            connection.rollback()
            return {
                "error": "Ride not found"
            }, 404

        if ride["ride_status"] != "REQUESTED":
            connection.rollback()
            return {
                "error": "Ride is not available for assignment"
            }, 409

        # 2. Find the highest-rated eligible driver
        cursor.execute("""
            SELECT d.driver_id, d.driver_name, d.phone, d.rating
            FROM Driver d
            WHERE d.is_available = TRUE
              AND (
                    d.locked_until IS NULL
                    OR d.locked_until <= NOW()
                  )
              AND NOT EXISTS (
                    SELECT 1
                    FROM Ride r
                    WHERE r.driver_id = d.driver_id
                      AND r.ride_status IN ('ASSIGNED', 'IN_PROGRESS')
                  )
            ORDER BY d.rating DESC, d.driver_id ASC
            LIMIT 1
            FOR UPDATE
        """)

        driver = cursor.fetchone()

        if not driver:
            connection.rollback()
            return {
                "error": "No available drivers found"
            }, 409

        # 3. Assign driver to ride
        cursor.execute("""
            UPDATE Ride
            SET driver_id = %s,
                ride_status = 'ASSIGNED'
            WHERE ride_id = %s
              AND ride_status = 'REQUESTED'
        """, (driver["driver_id"], ride_id))

        if cursor.rowcount != 1:
            connection.rollback()
            return {
                "error": "Ride assignment failed"
            }, 409

        # 4. Lock driver for estimated ride duration
        cursor.execute("""
            UPDATE Driver
            SET is_available = FALSE,
                locked_until = DATE_ADD(
                    NOW(),
                    INTERVAL %s MINUTE
                )
            WHERE driver_id = %s
        """, (
            ride["estimated_duration_min"],
            driver["driver_id"]
        ))

        connection.commit()

        return {
            "message": "Driver assigned successfully",
            "ride_id": ride_id,
            "driver_id": driver["driver_id"],
            "driver_name": driver["driver_name"],
            "driver_phone": driver["phone"],
            "driver_rating": float(driver["rating"]),
            "locked_duration_min": ride["estimated_duration_min"],
            "ride_status": "ASSIGNED"
        }, 200

    except Exception as e:
        if connection and connection.is_connected():
            connection.rollback()

        return {
            "error": str(e)
        }, 500

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


def assign_pending_rides():
    """Retry requested rides oldest-first after a driver is released."""
    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT ride_id FROM Ride WHERE ride_status = 'REQUESTED' ORDER BY booking_time, ride_id"
        )
        ride_ids = [row["ride_id"] for row in cursor.fetchall()]
    except Exception:
        return
    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()

    for ride_id in ride_ids:
        result, status = assign_driver(ride_id)
        if status == 409 and result.get("error") == "No available drivers found":
            break
