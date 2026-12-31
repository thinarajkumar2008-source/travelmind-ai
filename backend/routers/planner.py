import json
import math
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status
from backend.models import (
    GenerateItineraryRequest,
    CalculateBudgetRequest,
    SmartItineraryRequest,
    SaveTripRequest,
)
from backend.services.gemini_service import gemini_service
from backend.database.geo_db import geo_db

router = APIRouter(prefix="/planner", tags=["planner"])

DB_PATH = Path(__file__).resolve().parent.parent / "database" / "geo_database.sqlite"


def _init_trips_table() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS saved_itineraries (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                destination_city TEXT NOT NULL,
                destination_country TEXT NOT NULL,
                departure_date TEXT,
                return_date TEXT,
                trip_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_saved_itineraries_user ON saved_itineraries(user_id)")
        conn.commit()


_init_trips_table()


@router.post("/generate-smart")
async def generate_smart_itinerary(req: SmartItineraryRequest):
    """
    Generate a full smart itinerary using Gemini AI when configured,
    or a clearly labeled structured fallback template otherwise.
    """
    try:
        dep_dt = datetime.strptime(req.departureDate, "%Y-%m-%d")
        ret_dt = datetime.strptime(req.returnDate, "%Y-%m-%d")
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Dates must use YYYY-MM-DD format.",
        )

    if ret_dt < dep_dt:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Return date cannot be earlier than departure date.",
        )

    duration_days = (ret_dt - dep_dt).days + 1
    if duration_days > 21:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please keep smart itineraries to 21 days or fewer.",
        )

    # Resolve real coordinates from our 126-country DB if not supplied
    lat = req.latitude
    lng = req.longitude
    if lat is None or lng is None:
        matches, _ = geo_db.search_locations(req.destinationCity, limit=1)
        if matches:
            lat = matches[0]["latitude"]
            lng = matches[0]["longitude"]
        else:
            country = geo_db.get_country_by_code(req.destinationCountry)
            if country and country.get("latitude") is not None:
                lat = country["latitude"]
                lng = country["longitude"]

    plan = gemini_service.generate_smart_itinerary(req.model_dump(), duration_days)
    now_iso = datetime.now(timezone.utc).isoformat()
    trip_id = f"smart-{uuid.uuid4().hex[:10]}"

    return {
        "id": trip_id,
        "title": f"{duration_days}-Day {req.travelStyle} Trip to {req.destinationCity}",
        "origin": req.origin,
        "destinationCountry": req.destinationCountry,
        "destinationCity": req.destinationCity,
        "departureDate": req.departureDate,
        "returnDate": req.returnDate,
        "durationDays": duration_days,
        "travelersCount": req.travelersCount,
        "budgetAmount": req.budgetAmount,
        "currency": req.currency,
        "travelStyle": req.travelStyle,
        "preferences": req.preferences,
        "transportationPreference": req.transportationPreference,
        "accommodationPreference": req.accommodationPreference,
        "generatedBy": plan.get("generatedBy", "fallback"),
        "aiConfigured": bool(plan.get("aiConfigured", False)),
        "notice": plan.get("notice", "Estimated plan — verify details locally."),
        "summary": plan.get("summary", ""),
        "days": plan.get("days", []),
        "recommendedAttractions": plan.get("recommendedAttractions", []),
        "foodHighlights": plan.get("foodHighlights", []),
        "transportationSuggestions": plan.get("transportationSuggestions", []),
        "travelTips": plan.get("travelTips", []),
        "estimatedTotalBudget": plan.get("estimatedTotalBudget", req.budgetAmount),
        "budgetBreakdown": plan.get("budgetBreakdown", {}),
        "coordinates": {"lat": lat, "lng": lng} if lat is not None and lng is not None else None,
        "createdAt": now_iso,
    }


@router.get("/trips")
async def list_saved_trips(user_id: str = Query(..., min_length=1)):
    """List saved smart itineraries for the given user."""
    _init_trips_table()
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT trip_json FROM saved_itineraries
            WHERE user_id = ?
            ORDER BY updated_at DESC
            """,
            (user_id,),
        ).fetchall()
    return [json.loads(r["trip_json"]) for r in rows]


@router.post("/trips")
async def save_trip(req: SaveTripRequest):
    """Save or update a user's smart itinerary."""
    _init_trips_table()
    trip = req.trip
    trip_id = str(trip.get("id") or f"smart-{uuid.uuid4().hex[:10]}")
    trip["id"] = trip_id
    now_iso = datetime.now(timezone.utc).isoformat()

    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO saved_itineraries (
                id, user_id, title, destination_city, destination_country,
                departure_date, return_date, trip_json, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                title = excluded.title,
                trip_json = excluded.trip_json,
                updated_at = excluded.updated_at
            WHERE saved_itineraries.user_id = excluded.user_id
            """,
            (
                trip_id,
                req.userId,
                str(trip.get("title") or "Untitled Trip"),
                str(trip.get("destinationCity") or ""),
                str(trip.get("destinationCountry") or ""),
                str(trip.get("departureDate") or ""),
                str(trip.get("returnDate") or ""),
                json.dumps(trip),
                str(trip.get("createdAt") or now_iso),
                now_iso,
            ),
        )
        conn.commit()
    return {"status": "saved", "id": trip_id, "trip": trip}


@router.delete("/trips/{trip_id}")
async def delete_trip(trip_id: str, user_id: str = Query(..., min_length=1)):
    """Delete a saved trip only if it belongs to the requesting user."""
    _init_trips_table()
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.execute(
            "DELETE FROM saved_itineraries WHERE id = ? AND user_id = ?",
            (trip_id, user_id),
        )
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Trip not found or you do not have permission to delete it.",
            )
    return {"status": "deleted", "id": trip_id}


# --- Preserved Legacy Endpoints ---

@router.post("/itinerary")
async def generate_itinerary(req: GenerateItineraryRequest):
    days = []
    for i in range(1, req.durationDays + 1):
        days.append({
            "dayNumber": i,
            "title": f"Day {i}: Immersive Discovery of {req.destinationName}",
            "morningActivity": f"Explore key viewpoints and morning walks in {req.destinationName}",
            "afternoonActivity": f"Visit cultural landmarks and local neighborhoods in {req.destinationName}",
            "eveningActivity": f"Relaxing sunset spot and local dinner in {req.destinationName}",
            "recommendedRestaurant": f"Top local restaurant in {req.destinationName}",
            "estimatedDailyExpense": 40 * req.travelersCount
        })

    rate_per_day = 160 if req.budgetCategory == "luxury" else 50 if req.budgetCategory == "budget" else 90
    total = rate_per_day * req.durationDays * req.travelersCount

    return {
        "id": f"itin-{req.destinationId}",
        "destinationId": req.destinationId,
        "destinationName": req.destinationName,
        "durationDays": req.durationDays,
        "travelersCount": req.travelersCount,
        "days": days,
        "totalEstimatedCost": total,
        "currency": "USD"
    }


@router.post("/budget")
async def calculate_budget(req: CalculateBudgetRequest):
    multipliers = {
        "budget": {"hotel": 25, "food": 15, "transport": 10, "sightseeing": 8, "misc": 5},
        "moderate": {"hotel": 65, "food": 30, "transport": 22, "sightseeing": 18, "misc": 12},
        "luxury": {"hotel": 160, "food": 70, "transport": 50, "sightseeing": 40, "misc": 30}
    }
    rates = multipliers.get(req.tier, multipliers["moderate"])
    rooms = max(1, math.ceil(req.travelersCount / 2))
    hotel = rates["hotel"] * req.durationDays * rooms
    food = rates["food"] * req.durationDays * req.travelersCount
    transport = rates["transport"] * req.durationDays * req.travelersCount
    sightseeing = rates["sightseeing"] * req.durationDays * req.travelersCount
    misc = rates["misc"] * req.durationDays * req.travelersCount

    total = hotel + food + transport + sightseeing + misc
    per_person = int(total / req.travelersCount) if req.travelersCount > 0 else total

    return {
        "destinationId": req.destinationId,
        "destinationName": req.destinationName,
        "durationDays": req.durationDays,
        "travelersCount": req.travelersCount,
        "currency": req.currency,
        "tier": req.tier,
        "breakdown": {
            "accommodation": hotel,
            "food": food,
            "localTransport": transport,
            "sightseeing": sightseeing,
            "miscellaneous": misc
        },
        "totalBudget": total,
        "perPersonBudget": per_person,
        "moneySavingTips": [
            "Book eco-lodges or licensed homestays for authentic cultural immersion at lower rates.",
            "Hire a pre-negotiated round-trip vehicle instead of paying multiple short taxi surcharges.",
            "Sample traditional regional dishes at local neighborhood eateries."
        ]
    }
