from flask import Flask, jsonify
from flask_cors import CORS

from database.db import get_db_connection
from routes.driver_routes import drivers
from routes.rider_routes import riders
from routes.ride_routes import rides
from routes.category_routes import categories

app = Flask(__name__)
CORS(app)

app.register_blueprint(drivers)
app.register_blueprint(riders)
app.register_blueprint(rides)
app.register_blueprint(categories)


@app.route("/")
def home():
    return jsonify({
        "message": "Taxi Booking Management System API is running"
    })


@app.route("/api/test-db")
def test_db():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        cursor.execute("SELECT DATABASE()")
        result = cursor.fetchone()

        return jsonify({
            "status": "success",
            "database": result[0]
        })

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()


if __name__ == "__main__":
    app.run(debug=True, port=5000)
