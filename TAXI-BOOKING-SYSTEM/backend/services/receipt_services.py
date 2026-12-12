from database.db import get_db_connection
from decimal import Decimal, ROUND_HALF_UP
from datetime import datetime


def generate_receipt(ride_id):

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                r.ride_id,
                r.ride_status,
                r.pickup_location,
                r.drop_location,
                r.distance_km,
                r.fare,
                r.payment_mode,
                r.booking_time,
                r.start_time,
                r.completion_time,

                rd.rider_name,
                rd.phone AS rider_phone,

                d.driver_name,
                d.phone AS driver_phone,
                d.rating AS driver_rating,

                vc.category_name

            FROM Ride r

            JOIN Rider rd
                ON r.rider_id = rd.rider_id

            LEFT JOIN Driver d
                ON r.driver_id = d.driver_id

            JOIN VehicleCategory vc
                ON r.category_id = vc.category_id

            WHERE r.ride_id = %s
        """, (ride_id,))

        receipt = cursor.fetchone()

        if not receipt:
            return {"error": "Receipt not found"}, 404

        if receipt["ride_status"] != "COMPLETED":
            return {
                "error": "Receipt is available only for completed rides"
            }, 409

        # Convert Decimal values for JSON
        receipt["distance_km"] = float(receipt["distance_km"])
        receipt["fare"] = float(receipt["fare"])
        receipt["driver_rating"] = float(receipt["driver_rating"])

        for field in ["booking_time", "start_time", "completion_time"]:
            if receipt[field]:
                receipt[field] = receipt[field].isoformat()

        return {
            "message": "Receipt generated successfully",
            "receipt": receipt
        }, 200

    except Exception as e:
        return {"error": str(e)}, 500

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


def _format_inr(value):
    amount = Decimal(str(value or 0)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    integer, fraction = f"{amount:.2f}".split(".")
    if len(integer) > 3:
        last_three = integer[-3:]
        leading = integer[:-3]
        groups = []
        while leading:
            groups.insert(0, leading[-2:])
            leading = leading[:-2]
        integer = ",".join(groups + [last_three])
    return f"INR {integer}.{fraction}"


def _pdf_safe_text(value):
    # Standard PDF fonts use WinAnsi; keep printable characters and accents.
    text = str(value if value is not None else "—")
    text = text.replace("₹", "INR ").replace("—", "-").replace("–", "-").replace("→", "->")
    return text.encode("cp1252", errors="replace").decode("cp1252")


def _pdf_escape(value):
    return _pdf_safe_text(value).replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _timestamp_text(value):
    if not value:
        return "Not recorded"
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return parsed.strftime("%d %b %Y, %I:%M %p")
    except (TypeError, ValueError):
        return str(value)


def _wrap_pdf_text(value, max_chars=83):
    words = _pdf_safe_text(value).split()
    lines = []
    line = ""
    for word in words:
        candidate = f"{line} {word}".strip()
        if len(candidate) > max_chars and line:
            lines.append(line)
            line = word
        else:
            line = candidate
    if line:
        lines.append(line)
    return lines or ["-"]


def generate_receipt_pdf(receipt):
    """Build a one-page PDF from an already-fetched receipt dictionary."""
    commands = []

    def rect(x, y, width, height, color):
        commands.append(f"{color} rg {x} {y} {width} {height} re f")

    def line(x1, y1, x2, y2, color="#E4EBE5", width=1):
        r, g, b = _hex_rgb(color)
        commands.append(f"{r} {g} {b} RG {width} w {x1} {y1} m {x2} {y2} l S")

    def text(x, y, value, size=10, font="F1", color="#34473B"):
        r, g, b = _hex_rgb(color)
        commands.append(
            f"BT /{font} {size} Tf {r} {g} {b} rg 1 0 0 1 {x} {y} Tm ({_pdf_escape(value)}) Tj ET"
        )

    def field(label, value, x, y, width=238):
        text(x, y, label.upper(), 7, "F2", "#829087")
        lines = _wrap_pdf_text(value, max(16, int(width / 5.2)))
        for index, value_line in enumerate(lines[:3]):
            text(x, y - 15 - index * 12, value_line, 9, "F1", "#304438")
        return y - 28 - max(0, min(len(lines), 3) - 1) * 12

    def section(title, y):
        text(42, y, title.upper(), 8, "F2", "#66816D")
        line(42, y - 7, 553, y - 7)

    # The local helper uses hexadecimal colors to keep the PDF content readable.
    def _draw():
        rect(0, 748, 595, 94, "0.16 0.29 0.22")
        text(42, 806, "TAXI BOOKING", 17, "F2", "#FFFFFF")
        text(42, 787, "COMPLETED RIDE RECEIPT", 8, "F2", "#D5E2D7")
        text(454, 807, f"RIDE #{receipt['ride_id']}", 11, "F2", "#FFFFFF")
        text(42, 770, f"Booking date: {_timestamp_text(receipt.get('booking_time'))}", 8, "F1", "#E8EFE9")

        rect(42, 678, 511, 54, "0.94 0.97 0.94")
        text(58, 713, "TOTAL FARE", 7, "F2", "#6B7B70")
        text(58, 690, _format_inr(receipt.get("fare")), 19, "F2", "#234331")
        text(410, 713, "PAYMENT METHOD", 7, "F2", "#6B7B70")
        text(410, 692, receipt.get("payment_mode", "-"), 10, "F2", "#304438")

        section("Rider and driver", 650)
        field("Rider", receipt.get("rider_name"), 42, 630, 238)
        field("Rider phone", receipt.get("rider_phone"), 310, 630, 238)
        field("Driver", receipt.get("driver_name"), 42, 589, 238)
        field("Driver phone", receipt.get("driver_phone"), 310, 589, 238)
        field("Driver rating", f"{float(receipt.get('driver_rating') or 0):.2f} / 5", 42, 548, 238)
        field("Vehicle category", receipt.get("category_name"), 310, 548, 238)

        section("Trip details", 504)
        text(42, 483, "PICKUP", 7, "F2", "#829087")
        y = 468
        for value_line in _wrap_pdf_text(receipt.get("pickup_location"), 88)[:2]:
            text(42, y, value_line, 9)
            y -= 12
        text(42, 436, "DROP-OFF", 7, "F2", "#829087")
        y = 421
        for value_line in _wrap_pdf_text(receipt.get("drop_location"), 88)[:2]:
            text(42, y, value_line, 9)
            y -= 12
        field("Distance travelled", f"{float(receipt.get('distance_km') or 0):.2f} km", 42, 386, 238)

        section("Ride timeline", 350)
        field("Booked", _timestamp_text(receipt.get("booking_time")), 42, 330, 238)
        field("Ride started", _timestamp_text(receipt.get("start_time")), 310, 330, 238)
        field("Ride completed", _timestamp_text(receipt.get("completion_time")), 42, 289, 238)

        line(42, 244, 553, 244)
        text(42, 225, "Thank you for riding with us.", 10, "F2", "#304438")
        text(42, 208, "This receipt was generated electronically.", 8, "F1", "#829087")
        text(42, 43, f"Ride #{receipt['ride_id']}  |  {receipt.get('payment_mode', '-')}", 7, "F1", "#829087")

    # Keep this local to avoid adding a PDF dependency to the Flask app.
    def _hex_rgb(color):
        color = color.lstrip("#")
        return tuple(round(int(color[i:i + 2], 16) / 255, 3) for i in (0, 2, 4))

    _draw()
    stream = ("\n".join(commands) + "\n").encode("cp1252", errors="replace")
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
        b"<< /Length " + str(len(stream)).encode("ascii") + b" >>\nstream\n" + stream + b"endstream",
    ]
    pdf = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = [0]
    for number, body in enumerate(objects, start=1):
        offsets.append(len(pdf))
        pdf.extend(f"{number} 0 obj\n".encode("ascii"))
        pdf.extend(body)
        pdf.extend(b"\nendobj\n")
    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(offsets)}\n".encode("ascii"))
    pdf.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    pdf.extend(
        f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode("ascii")
    )
    return bytes(pdf)
