import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
headers = {"Authorization": "Bearer mock_token"}

def test_crop_crud():
    # 1. Create farm first
    farm_res = client.post("/api/v1/farms", json={
        "farmName": "Crop Test Farm",
        "location": "Mysore, KA",
        "latitude": 12.2958,
        "longitude": 76.6394,
        "area": 1.5,
        "cropType": "Potato"
    }, headers=headers)
    farm_id = farm_res.json()["data"]["farmId"]

    # 2. Add crop
    crop_res = client.post(f"/api/v1/farms/{farm_id}/crops", json={
        "farmId": farm_id,
        "cropName": "Kufri Jyoti Potato",
        "cropType": "Potato",
        "variety": "Hybrid-01",
        "sowingDate": "2026-05-10",
        "growthStage": "Flowering"
    }, headers=headers)
    assert crop_res.status_code == 201
    crop_id = crop_res.json()["data"]["cropId"]

    # 3. Get crops for farm
    list_res = client.get(f"/api/v1/farms/{farm_id}/crops", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()["data"]) >= 1
