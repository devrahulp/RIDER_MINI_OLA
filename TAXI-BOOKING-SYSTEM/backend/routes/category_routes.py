from flask import Blueprint, jsonify
from database.db import get_db_connection

categories = Blueprint("categories", __name__, url_prefix="/api/vehicle-categories")


@categories.get("")
def get_vehicle_categories():
    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT category_id, category_name, base_fare, fare_per_km, capacity
            FROM VehicleCategory
            ORDER BY base_fare, category_name
        """)
        return jsonify(cursor.fetchall()), 200
    except Exception:
        return jsonify(error="Unable to load vehicle categories"), 503
    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()
