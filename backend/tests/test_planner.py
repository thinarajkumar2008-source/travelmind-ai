from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_generate_smart_itinerary_fallback():
    payload = {
        "origin": "Chennai",
        "destinationCountry": "Japan",
        "destinationCity": "Kyoto",
        "departureDate": "2026-11-10",
        "returnDate": "2026-11-12",
        "travelersCount": 2,
        "budgetAmount": 1200,
        "currency": "USD",
        "travelStyle": "Cultural",
        "preferences": ["Photography", "Local Markets"],
        "transportationPreference": "Train / Rail",
        "accommodationPreference": "Boutique Hotel",
    }
    res = client.post("/api/planner/generate-smart", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["durationDays"] == 3
    assert len(data["days"]) == 3
    assert data["destinationCity"] == "Kyoto"
    assert data["generatedBy"] in ("gemini-ai", "fallback")
    assert "notice" in data
    assert len(data["days"][0]["activities"]) >= 3


def test_generate_smart_itinerary_invalid_dates():
    payload = {
        "origin": "Kochi",
        "destinationCountry": "France",
        "destinationCity": "Paris",
        "departureDate": "2026-11-15",
        "returnDate": "2026-11-10",
        "travelersCount": 2,
        "budgetAmount": 1000,
        "currency": "USD",
        "travelStyle": "Romantic",
    }
    res = client.post("/api/planner/generate-smart", json=payload)
    assert res.status_code == 400
    assert "Return date" in res.json()["detail"]


def test_save_list_delete_trip_with_ownership():
    trip = {
        "id": "smart-test-owner-01",
        "title": "Test Trip to Bali",
        "origin": "Mumbai",
        "destinationCity": "Bali",
        "destinationCountry": "Indonesia",
        "departureDate": "2026-12-01",
        "returnDate": "2026-12-03",
        "durationDays": 3,
        "days": [],
    }
    save_res = client.post("/api/planner/trips", json={"userId": "user-a", "trip": trip})
    assert save_res.status_code == 200
    assert save_res.json()["id"] == "smart-test-owner-01"

    list_res = client.get("/api/planner/trips?user_id=user-a")
    assert list_res.status_code == 200
    assert any(t["id"] == "smart-test-owner-01" for t in list_res.json())

    # Another user cannot delete user-a's trip
    bad_del = client.delete("/api/planner/trips/smart-test-owner-01?user_id=user-b")
    assert bad_del.status_code == 404

    # Owner can delete
    ok_del = client.delete("/api/planner/trips/smart-test-owner-01?user_id=user-a")
    assert ok_del.status_code == 200


def test_budget_odd_travelers_room_rounding():
    res = client.post(
        "/api/planner/budget",
        json={
            "destinationId": "paris",
            "destinationName": "Paris",
            "durationDays": 2,
            "travelersCount": 3,
            "tier": "moderate",
            "currency": "USD",
        },
    )
    assert res.status_code == 200
    # 3 travelers => ceil(3/2) = 2 rooms * $65 * 2 days = $260
    assert res.json()["breakdown"]["accommodation"] == 260
