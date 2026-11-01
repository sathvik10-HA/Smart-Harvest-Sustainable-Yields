import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
headers = {"Authorization": "Bearer mock_token"}

def test_create_and_list_farm():
    payload = {
        "farmName": "Test Harvest Farm",
        "location": "Mandya, KA",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "boundary": {
            "type": "Polygon",
            "coordinates": [[[77.59, 12.97], [77.60, 12.97], [77.60, 12.98], [77.59, 12.98], [77.59, 12.97]]]
        },
        "area": 2.5,
        "cropType": "Tomato",
        "sowingDate": "2026-06-01",
        "expectedHarvestDate": "2026-10-01"
    }

    # Create farm
    res = client.post("/api/v1/farms", json=payload, headers=headers)
    assert res.status_code == 201
    farm_data = res.json()["data"]
    assert farm_data["farmName"] == "Test Harvest Farm"
    farm_id = farm_data["farmId"]

    # List farms
    res_list = client.get("/api/v1/farms", headers=headers)
    assert res_list.status_code == 200
    assert len(res_list.json()["data"]) >= 1

    # Get farm detail
    res_detail = client.get(f"/api/v1/farms/{farm_id}", headers=headers)
    assert res_detail.status_code == 200
    assert res_detail.json()["data"]["farmId"] == farm_id
