
from flask import Blueprint, jsonify
from database.db import get_db_connection

drivers = Blueprint(
    "drivers",
    __name__,
    url_prefix="/api/drivers"
)


# GET all drivers
@drivers.route("/", methods=["GET"])
def get_drivers():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                driver_id,
                driver_name,
                phone,
                license_number,
                rating,
                is_available,
                locked_until
            FROM Driver
            ORDER BY rating DESC
        """)

        result = cursor.fetchall()
        return jsonify(result), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# GET driver by ID
@drivers.route("/<int:driver_id>", methods=["GET"])
def get_driver(driver_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT * FROM Driver WHERE driver_id = %s",
            (driver_id,)
        )

        driver = cursor.fetchone()

        if not driver:
            return jsonify({"message": "Driver not found"}), 404

        return jsonify(driver), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()
