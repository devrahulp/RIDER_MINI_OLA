from flask import Blueprint, jsonify
from database.db import get_db_connection

riders = Blueprint("riders", __name__, url_prefix="/api/riders")


@riders.route("/", methods=["GET"])
def get_riders():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT rider_id, rider_name, phone, email
            FROM Rider
            ORDER BY rider_id
        """)

        return jsonify(cursor.fetchall()), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()


@riders.route("/<int:rider_id>", methods=["GET"])
def get_rider(rider_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT * FROM Rider WHERE rider_id = %s",
            (rider_id,)
        )

        rider = cursor.fetchone()

        if not rider:
            return jsonify({"message": "Rider not found"}), 404

        return jsonify(rider), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()
