import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
headers = {"Authorization": "Bearer mock_token"}

def test_recommendation_and_report_generation():
    # 1. Create farm
    farm_res = client.post("/api/v1/farms", json={
        "farmName": "Rec Test Farm",
        "location": "Mandya, KA",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "area": 3.0,
        "cropType": "Tomato"
    }, headers=headers)
    farm_id = farm_res.json()["data"]["farmId"]

    # 2. Get recommendations
    rec_res = client.get(f"/api/v1/recommendations/farm/{farm_id}", headers=headers)
    assert rec_res.status_code == 200
    rec_data = rec_res.json()["data"]
    assert "irrigationAdvice" in rec_data
    assert "fertilizerAdvice" in rec_data

    # 3. Get farm report
    rep_res = client.get(f"/api/v1/reports/farm/{farm_id}", headers=headers)
    assert rep_res.status_code == 200
    rep_data = rep_res.json()["data"]
    assert rep_data["farmId"] == farm_id
    assert "summaryObservations" in rep_data
