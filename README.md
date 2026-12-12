# Taxi Booking Management System

A full-stack taxi booking demo with a React map-based booking interface, a Flask REST API, and a MySQL database.

## Features

- Choose pickup and destination points on a map and get route, duration, and fare estimates.
- Book rides using available riders, vehicle categories, and payment methods.
- Rider, driver, and admin demo dashboards for ride status, activity, and receipts.
- Start and complete rides, and view or download ride receipts as PDFs.

Map routing and address lookup use public OpenStreetMap-based services and require an internet connection.

## Requirements

- Docker with Docker Compose
- Python and pip
- Node.js and npm

## Setup

Run the following commands from the repository root.

### 1. Configure the database

On first setup, copy the example file to `TAXI-BOOKING-SYSTEM/backend/.env` and set a strong `MYSQL_ROOT_PASSWORD`.

PowerShell:

```powershell
Copy-Item TAXI-BOOKING-SYSTEM\backend\.env.example TAXI-BOOKING-SYSTEM\backend\.env
```

macOS/Linux:

```sh
cp TAXI-BOOKING-SYSTEM/backend/.env.example TAXI-BOOKING-SYSTEM/backend/.env
```

Keep `MYSQL_DATABASE=TaxiBookingDB` when using the supplied SQL scripts; they select that database by name. `backend/.env` is ignored by Git.

### 2. Start MySQL and initialize the database

```sh
cd TAXI-BOOKING-SYSTEM
docker compose up -d
```

Wait for MySQL to finish starting. On a fresh database, create the tables and optionally load development seed data:

PowerShell:

```powershell
Get-Content -Raw database\schema.sql | docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
Get-Content -Raw database\insert_data.sql | docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
```

macOS/Linux:

```sh
docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < database/schema.sql
docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < database/insert_data.sql
```

The seed-data step is optional. Do not rerun the schema script against a database that already has these tables.

### 3. Run the Flask API

In a new terminal:

```sh
cd TAXI-BOOKING-SYSTEM/backend
python -m venv .venv
```

Activate the virtual environment:

```powershell
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
```

```sh
# macOS/Linux
source .venv/bin/activate
```

Then install dependencies and start the API:

```sh
python -m pip install -r requirements.txt
python app.py
```

The API listens on `http://localhost:5000`. Check `http://localhost:5000/` for the status message and `http://localhost:5000/api/test-db` to verify the database connection.

### 4. Run the React frontend

In another terminal:

```sh
cd TAXI-BOOKING-SYSTEM/frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`). The frontend uses `VITE_API_BASE_URL` from `frontend/.env` when set; otherwise it defaults to `http://localhost:5000`.

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/` | API status |
| `GET` | `/api/test-db` | Database connection check |
| `GET` | `/api/vehicle-categories` | List vehicle categories |
| `GET` | `/api/drivers/`, `/api/drivers/<id>` | List or view drivers |
| `GET` | `/api/riders/`, `/api/riders/<id>` | List or view riders |
| `GET` | `/api/rides/`, `/api/rides/<id>` | List or view rides |
| `POST` | `/api/rides/estimate` | Estimate route and fare |
| `POST` | `/api/rides/book` | Book a ride |
| `POST` | `/api/rides/<id>/assign` | Assign a driver |
| `POST` | `/api/rides/<id>/start` | Start a ride |
| `POST` | `/api/rides/<id>/complete` | Complete a ride |
| `GET` | `/api/rides/<id>/receipt` | View a receipt |
| `GET` | `/api/rides/<id>/receipt/pdf` | Download a receipt PDF |

## Project layout

```text
TAXI-BOOKING-SYSTEM/
├── backend/       Flask API, services, and database connection
├── database/      MySQL schema, seed data, and query examples
├── frontend/      React and Vite application
└── docker-compose.yml
```

## Development note

This is a demonstration project and does not provide authentication or authorization. Do not expose it to untrusted networks without adding appropriate access controls.
