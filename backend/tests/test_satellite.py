import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
headers = {"Authorization": "Bearer mock_token"}

def test_satellite_ndvi_analysis():
    # 1. Create farm
    farm_res = client.post("/api/v1/farms", json={
        "farmName": "NDVI Test Farm",
        "location": "Mandya, KA",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "area": 2.0,
        "cropType": "Tomato"
    }, headers=headers)
    farm_id = farm_res.json()["data"]["farmId"]

    # 2. Run NDVI
    ndvi_res = client.post("/api/v1/satellite/ndvi", json={
        "farmId": farm_id,
        "startDate": "2026-07-01",
        "endDate": "2026-07-31"
    }, headers=headers)
    assert ndvi_res.status_code == 200
    ndvi_data = ndvi_res.json()["data"]
    assert "meanNDVI" in ndvi_data
    assert "status" in ndvi_data
