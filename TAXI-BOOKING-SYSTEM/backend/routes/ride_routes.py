
from flask import Blueprint, jsonify, send_file
from io import BytesIO
from database.db import get_db_connection
from flask import request
from services.ride_services import (
    calculate_road_distance_details,
    calculate_duration,
    calculate_fare
)
from services.receipt_services import generate_receipt, generate_receipt_pdf
from services.ride_lifecycle import start_ride, complete_ride
from services.driver_services import assign_driver
rides = Blueprint(
    "rides",
    __name__,
    url_prefix="/api/rides"
)


@rides.route("/estimate", methods=["POST"])
def estimate_ride():
    data = request.get_json(silent=True) or {}
    required = (
        "category_id",
        "pickup_latitude",
        "pickup_longitude",
        "drop_latitude",
        "drop_longitude",
    )
    missing = [field for field in required if data.get(field) is None]
    if missing:
        return jsonify(error="Missing required fields", fields=missing), 400

    try:
        pickup_lat = float(data["pickup_latitude"])
        pickup_lon = float(data["pickup_longitude"])
        drop_lat = float(data["drop_latitude"])
        drop_lon = float(data["drop_longitude"])
    except (TypeError, ValueError):
        return jsonify(error="Coordinates must be numeric"), 400

    if not (-90 <= pickup_lat <= 90 and -180 <= pickup_lon <= 180
            and -90 <= drop_lat <= 90 and -180 <= drop_lon <= 180):
        return jsonify(error="Coordinates are outside valid latitude/longitude ranges"), 400

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT category_id, base_fare, fare_per_km FROM VehicleCategory WHERE category_id = %s",
            (data["category_id"],),
        )
        category = cursor.fetchone()
        if not category:
            return jsonify(error="Vehicle category not found"), 404

        route = calculate_road_distance_details(pickup_lat, pickup_lon, drop_lat, drop_lon)
        distance = route["distance_km"]
        if distance <= 0:
            return jsonify(error="Pickup and drop locations must be different"), 400

        return jsonify(
            category_id=category["category_id"],
            distance_km=distance,
            distance_source=route["distance_source"],
            estimated_duration_min=calculate_duration(distance),
            estimated_fare=calculate_fare(distance, category["base_fare"], category["fare_per_km"]),
        ), 200
    except Exception:
        return jsonify(error="Unable to calculate a fare estimate"), 503
    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()


# GET all rides
@rides.route("/", methods=["GET"])
def get_rides():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                r.ride_id,
                r.rider_id,
                r.driver_id,
                r.category_id,
                ri.rider_name,
                d.driver_name,
                d.phone AS driver_phone,
                d.rating AS driver_rating,
                vc.category_name,
                r.pickup_location,
                r.drop_location,
                r.distance_km,
                r.fare,
                r.estimated_duration_min,
                r.ride_status,
                r.payment_mode,
                r.booking_time,
                r.completion_time
            FROM Ride r
            JOIN Rider ri
                ON r.rider_id = ri.rider_id
            LEFT JOIN Driver d
                ON r.driver_id = d.driver_id
            JOIN VehicleCategory vc
                ON r.category_id = vc.category_id
            ORDER BY r.booking_time DESC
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


# GET ride by ID
@rides.route("/<int:ride_id>", methods=["GET"])
def get_ride(ride_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                r.*,
                ri.rider_name,
                ri.phone AS rider_phone,
                d.driver_name,
                d.phone AS driver_phone,
                vc.category_name
            FROM Ride r
            JOIN Rider ri
                ON r.rider_id = ri.rider_id
            LEFT JOIN Driver d
                ON r.driver_id = d.driver_id
            JOIN VehicleCategory vc
                ON r.category_id = vc.category_id
            WHERE r.ride_id = %s
        """, (ride_id,))

        ride = cursor.fetchone()

        if not ride:
            return jsonify({"message": "Ride not found"}), 404

        return jsonify(ride), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# POST: Book a new ride
@rides.route("/book", methods=["POST"])
def book_ride():
    connection = None
    cursor = None

    try:
        data = request.get_json()

        required_fields = [
            "rider_id",
            "category_id",
            "pickup_location",
            "drop_location",
            "pickup_latitude",
            "pickup_longitude",
            "drop_latitude",
            "drop_longitude",
            "payment_mode"
        ]

        for field in required_fields:
            if field not in data:
                return jsonify({
                    "error": f"Missing field: {field}"
                }), 400

        payment_mode = str(data["payment_mode"]).upper()

        if payment_mode not in ["CASH", "UPI", "CARD"]:
            return jsonify({
                "error": "Invalid payment mode"
            }), 400

        # Calculate distance
        route = calculate_road_distance_details(
            data["pickup_latitude"],
            data["pickup_longitude"],
            data["drop_latitude"],
            data["drop_longitude"]
        )
        distance = route["distance_km"]

        if distance <= 0:
            return jsonify({
                "error": "Pickup and drop locations must be different"
            }), 400

        # Calculate estimated duration
        duration = calculate_duration(distance)

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Fetch vehicle category pricing
        cursor.execute("""
            SELECT base_fare, fare_per_km
            FROM VehicleCategory
            WHERE category_id = %s
        """, (data["category_id"],))

        category = cursor.fetchone()

        if not category:
            return jsonify({
                "error": "Vehicle category not found"
            }), 404

        # Calculate fare
        fare = calculate_fare(
            distance,
            category["base_fare"],
            category["fare_per_km"]
        )

        # Insert ride
        cursor.execute("""
            INSERT INTO Ride (
                rider_id,
                category_id,
                pickup_location,
                drop_location,
                pickup_latitude,
                pickup_longitude,
                drop_latitude,
                drop_longitude,
                distance_km,
                estimated_duration_min,
                fare,
                ride_status,
                payment_mode
            )
            VALUES (
                %s, %s, %s, %s, %s, %s, %s, %s,
                %s, %s, %s, 'REQUESTED', %s
            )
        """, (
            data["rider_id"],
            data["category_id"],
            data["pickup_location"],
            data["drop_location"],
            data["pickup_latitude"],
            data["pickup_longitude"],
            data["drop_latitude"],
            data["drop_longitude"],
            distance,
            duration,
            fare,
            payment_mode
        ))

        ride_id = cursor.lastrowid
        connection.commit()

        # Assignment is a follow-up operation: a failure must not undo the booking.
        cursor.close()
        cursor = None
        connection.close()
        connection = None
        assignment = None
        try:
            assignment, assignment_status = assign_driver(ride_id)
            if assignment_status >= 500:
                assignment = None
        except Exception:
            assignment = None

        if assignment and assignment.get("ride_status") == "ASSIGNED":
            return jsonify({
                "message": "Ride booked and driver assigned",
                "ride_id": ride_id,
                "distance_km": distance,
                "distance_source": route["distance_source"],
                "estimated_duration_min": duration,
                "fare": fare,
                **assignment,
            }), 201

        return jsonify({
            "message": "Searching for an available driver",
            "ride_id": ride_id,
            "distance_km": distance,
            "distance_source": route["distance_source"],
            "estimated_duration_min": duration,
            "fare": fare,
            "ride_status": "REQUESTED"
        }), 201

    except Exception as e:
        if connection and connection.is_connected():
            connection.rollback()

        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

# POST: Assign driver to a ride
@rides.route("/<int:ride_id>/assign", methods=["POST"])
def assign_ride_driver(ride_id):

    result, status_code = assign_driver(ride_id)

    return jsonify(result), status_code


# POST: Start a ride
@rides.route("/<int:ride_id>/start", methods=["POST"])
def start_ride_route(ride_id):
    result, status_code = start_ride(ride_id)
    return jsonify(result), status_code


# POST: Complete a ride
@rides.route("/<int:ride_id>/complete", methods=["POST"])
def complete_ride_route(ride_id):
    result, status_code = complete_ride(ride_id)
    return jsonify(result), status_code



# GET: Generate ride receipt
@rides.route("/<int:ride_id>/receipt", methods=["GET"])
def get_ride_receipt(ride_id):
    result, status_code = generate_receipt(ride_id)
    return jsonify(result), status_code


# GET: Download a completed ride receipt as PDF
@rides.route("/<int:ride_id>/receipt/pdf", methods=["GET"])
def download_ride_receipt(ride_id):
    result, status_code = generate_receipt(ride_id)
    if status_code != 200:
        return jsonify(result), status_code

    pdf = generate_receipt_pdf(result["receipt"])
    return send_file(
        BytesIO(pdf),
        mimetype="application/pdf",
        as_attachment=True,
        download_name=f"ride-{ride_id}-receipt.pdf",
    )
