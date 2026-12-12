
import math
import json
from decimal import Decimal, ROUND_HALF_UP
from urllib.error import URLError
from urllib.request import urlopen


# Calculate distance using Haversine formula
def _round_km(distance):
    return float(Decimal(str(distance)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def calculate_distance(pickup_lat, pickup_lon, drop_lat, drop_lon):

    earth_radius = 6371  # kilometres

    lat1 = math.radians(float(pickup_lat))
    lon1 = math.radians(float(pickup_lon))

    lat2 = math.radians(float(drop_lat))
    lon2 = math.radians(float(drop_lon))

    delta_lat = lat2 - lat1
    delta_lon = lon2 - lon1

    a = (
        math.sin(delta_lat / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(delta_lon / 2) ** 2
    )

    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    distance = earth_radius * c

    return _round_km(distance)


def calculate_road_distance_details(pickup_lat, pickup_lon, drop_lat, drop_lon):
    """Return a rounded OSRM road distance or a clearly identified fallback."""
    try:
        coordinates = f"{float(pickup_lon)},{float(pickup_lat)};{float(drop_lon)},{float(drop_lat)}"
        url = f"https://router.project-osrm.org/route/v1/driving/{coordinates}?overview=false&steps=false"
        with urlopen(url, timeout=5) as response:
            payload = json.loads(response.read().decode("utf-8"))
        if payload.get("code") == "Ok" and payload.get("routes"):
            return {
                "distance_km": _round_km(float(payload["routes"][0]["distance"]) / 1000),
                "distance_source": "osrm",
            }
    except (URLError, OSError, TypeError, ValueError, KeyError):
        pass
    return {
        "distance_km": calculate_distance(pickup_lat, pickup_lon, drop_lat, drop_lon),
        "distance_source": "haversine",
    }


def calculate_road_distance(pickup_lat, pickup_lon, drop_lat, drop_lon):
    """Preserve the existing distance API used by booking and lifecycle code."""
    return calculate_road_distance_details(
        pickup_lat, pickup_lon, drop_lat, drop_lon
    )["distance_km"]


# Calculate estimated travel duration
def calculate_duration(distance_km):

    estimated_speed = 30  # km/hour

    duration = math.ceil((distance_km / estimated_speed) * 60)

    return max(1, duration)


# Calculate ride fare
def calculate_fare(distance_km, base_fare, fare_per_km):
    distance = Decimal(str(_round_km(distance_km)))
    base = Decimal(str(base_fare))
    rate = Decimal(str(fare_per_km))
    fare = base + distance * rate
    return float(fare.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
