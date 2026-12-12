from database.db import get_db_connection
from services.driver_services import assign_pending_rides


def start_ride(ride_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT ride_id, driver_id, ride_status
            FROM Ride
            WHERE ride_id = %s
            FOR UPDATE
        """, (ride_id,))

        ride = cursor.fetchone()

        if not ride:
            connection.rollback()
            return {"error": "Ride not found"}, 404

        if ride["ride_status"] != "ASSIGNED":
            connection.rollback()
            return {"error": "Only assigned rides can be started"}, 409

        if ride["driver_id"] is None:
            connection.rollback()
            return {"error": "No driver assigned"}, 409

        cursor.execute("""
            SELECT driver_id, is_available
            FROM Driver
            WHERE driver_id = %s
            FOR UPDATE
        """, (ride["driver_id"],))

        driver = cursor.fetchone()

        if not driver or driver["is_available"]:
            connection.rollback()
            return {"error": "Driver availability is inconsistent"}, 409

        cursor.execute("""
            UPDATE Ride
            SET ride_status = 'IN_PROGRESS',
                start_time = NOW()
            WHERE ride_id = %s
        """, (ride_id,))

        connection.commit()

        return {
            "message": "Ride started successfully",
            "ride_id": ride_id,
            "ride_status": "IN_PROGRESS"
        }, 200

    except Exception as e:
        if connection and connection.is_connected():
            connection.rollback()
        return {"error": str(e)}, 500

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()


def complete_ride(ride_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT ride_id, driver_id, ride_status
            FROM Ride
            WHERE ride_id = %s
            FOR UPDATE
        """, (ride_id,))

        ride = cursor.fetchone()

        if not ride:
            connection.rollback()
            return {"error": "Ride not found"}, 404

        if ride["ride_status"] != "IN_PROGRESS":
            connection.rollback()
            return {"error": "Only ongoing rides can be completed"}, 409

        if ride["driver_id"] is None:
            connection.rollback()
            return {"error": "No driver assigned to this ride"}, 409

        cursor.execute("""
            UPDATE Ride
            SET ride_status = 'COMPLETED',
                completion_time = NOW()
            WHERE ride_id = %s
        """, (ride_id,))

        cursor.execute("""
            UPDATE Driver
            SET is_available = TRUE,
                locked_until = NULL
            WHERE driver_id = %s
        """, (ride["driver_id"],))

        connection.commit()

        # Release is committed before retries; assignment errors must not undo completion.
        try:
            assign_pending_rides()
        except Exception:
            pass

        return {
            "message": "Ride completed successfully",
            "ride_id": ride_id,
            "driver_id": ride["driver_id"],
            "ride_status": "COMPLETED",
            "driver_released": True
        }, 200

    except Exception as e:
        if connection and connection.is_connected():
            connection.rollback()
        return {"error": str(e)}, 500

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()
