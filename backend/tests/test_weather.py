import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
headers = {"Authorization": "Bearer mock_token"}

def test_current_weather_and_forecast():
    res_curr = client.get("/api/v1/weather/current?latitude=12.9716&longitude=77.5946", headers=headers)
    assert res_curr.status_code == 200
    curr_data = res_curr.json()["data"]
    assert "temperature" in curr_data
    assert "humidity" in curr_data
    assert "alerts" in curr_data

    res_fore = client.get("/api/v1/weather/forecast?latitude=12.9716&longitude=77.5946", headers=headers)
    assert res_fore.status_code == 200
    fore_data = res_fore.json()["data"]
    assert len(fore_data["forecast"]) == 5
