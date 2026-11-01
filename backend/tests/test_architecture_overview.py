"""
Behavior tests mapped to the Agricultural Software & Analytics overview:

  Data Inputs & APIs  → weather, satellite/GEE, spectral indices
  Cloud Analytics Hub → ML disease, data fusion recommendations, decision support
  Farmer App          → Indian-language UI, weather alerts, crop guidance, NPK advice
  Expected Outcomes   → yield/stress signals, resource advice, automated insights
"""

import os
import re
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.recommendations.fertilizer import generate_fertilizer_recommendation
from app.recommendations.recommendation_engine import recommendation_engine
from app.satellite.ndvi import classify_vegetation_status, compute_ndvi_from_bands
from app.weather.weather_alerts import generate_weather_alerts

client = TestClient(app)
headers = {"Authorization": "Bearer mock_token"}

REPO_ROOT = Path(__file__).resolve().parents[2]
FARMER_APP_HTML = REPO_ROOT / "index.html"
TRANSLATIONS = REPO_ROOT / "translations.js"


def test_hub_health_reports_analytics_services():
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["status"] == "healthy"
    services = data["services"]
    assert services["weather"] == "available"
    assert services["satellite"] == "available"
    assert services["ai_model"] in {"loaded", "vision_fallback_active"}


def test_weather_api_current_and_forecast_for_farmer_alerts():
    try:
        res_curr = client.get(
            "/api/v1/weather/current?latitude=12.5218&longitude=76.8951",
            headers=headers,
            timeout=12.0,
        )
    except Exception as exc:
        pytest.skip(f"Weather current API unavailable: {exc}")
    if res_curr.status_code != 200:
        pytest.skip(f"Weather current API returned {res_curr.status_code}")
    curr = res_curr.json()["data"]
    assert "temperature" in curr
    assert "humidity" in curr
    assert "alerts" in curr

    res_fore = client.get(
        "/api/v1/weather/forecast?latitude=12.5218&longitude=76.8951",
        headers=headers,
        timeout=12.0,
    )
    if res_fore.status_code != 200:
        pytest.skip(f"Weather forecast API returned {res_fore.status_code}")
    forecast = res_fore.json()["data"]
    assert "forecast" in forecast
    assert len(forecast["forecast"]) >= 5


def test_open_meteo_weather_api_by_location():
    try:
        res = client.get("/api/v1/weather/open-meteo/location?name=Mandya", timeout=12.0)
    except Exception as exc:
        pytest.skip(f"Open-Meteo unavailable: {exc}")
    if res.status_code != 200:
        pytest.skip(f"Open-Meteo returned {res.status_code}: {res.text[:200]}")
    payload = res.json()
    data = payload.get("data", payload)
    assert data, "Open-Meteo location weather should return data"


def test_spectral_ndvi_computation_and_early_stress_detection():
    nir = np.array([[0.9, 0.4], [0.2, 0.05]], dtype=float)
    red = np.array([[0.1, 0.3], [0.3, 0.4]], dtype=float)
    ndvi = compute_ndvi_from_bands(nir, red)
    assert ndvi.shape == (2, 2)
    assert np.all(ndvi >= -1.0) and np.all(ndvi <= 1.0)
    assert classify_vegetation_status(float(ndvi.max())) == "Healthy"
    assert classify_vegetation_status(0.10) == "Severe Stress / Bare Soil"


def test_gee_sentinel_ndvi_analysis_fuses_satellite_inputs():
    status = client.get("/api/v1/gee/status")
    assert status.status_code == 200
    status_data = status.json()["data"]
    assert "available" in status_data
    assert "fallback_active" in status_data

    ndvi = client.post(
        "/api/v1/gee/ndvi",
        json={"farmId": "farm-demo-1", "startDate": "2026-07-01", "endDate": "2026-07-31"},
    )
    assert ndvi.status_code == 200
    data = ndvi.json()["data"]
    assert "meanNDVI" in data
    assert 0.0 <= float(data["meanNDVI"]) <= 1.0
    assert data["status"] in {"Healthy", "Moderate", "Stressed", "Severe Stress / Bare Soil"}


def test_ml_decision_support_returns_npk_urea_dap_guidance():
    potato = generate_fertilizer_recommendation("Potato", "Vegetative")
    assert "Urea" in potato or "DAP" in potato

    tomato = generate_fertilizer_recommendation("Tomato", "Vegetative")
    assert "NPK" in tomato

    recs = recommendation_engine.generate_recommendations(
        farm_id="farm-demo-1",
        crop_type="Tomato",
        growth_stage="Vegetative",
        weather_data={"rainfall": 18.0, "temperature": 37.0, "weatherCondition": "Rain"},
        ndvi_data={"status": "Stressed", "meanNDVI": 0.32},
    )
    assert recs["irrigationAdvice"]
    assert recs["fertilizerAdvice"]
    assert recs["diseaseAdvice"]
    assert recs["weatherAdvice"]
    assert "satellite" in recs["disclaimer"].lower() or "decision-support" in recs["disclaimer"].lower()


def test_weather_alerts_cover_precipitation_and_risk_timing():
    alerts = generate_weather_alerts(
        {"temperature": 38.0, "rainfall": 16.0, "windSpeed": 32.0, "humidity": 80.0}
    )
    types = {a["alertType"] for a in alerts}
    assert "HEAVY_RAIN" in types
    assert "HIGH_TEMPERATURE" in types
    assert "STRONG_WIND" in types


def test_farm_recommendation_endpoint_is_actionable_decision_support():
    farm_res = client.post(
        "/api/v1/farms",
        json={
            "farmName": "Overview Test Farm",
            "location": "Mandya, KA",
            "latitude": 12.5218,
            "longitude": 76.8951,
            "area": 2.5,
            "cropType": "Tomato",
        },
        headers=headers,
    )
    assert farm_res.status_code in (200, 201)
    farm_id = farm_res.json()["data"]["farmId"]

    rec_res = client.get(f"/api/v1/recommendations/farm/{farm_id}", headers=headers)
    assert rec_res.status_code == 200
    rec = rec_res.json()["data"]
    assert rec["fertilizerAdvice"]
    assert rec["irrigationAdvice"]


def test_farmer_app_exposes_indian_languages_weather_crop_and_fertilizer_ui():
    html = FARMER_APP_HTML.read_text(encoding="utf-8")
    translations = TRANSLATIONS.read_text(encoding="utf-8")

    for lang in ("en", "hi", "kn", "ta", "te", "ml"):
        assert f'value="{lang}"' in html
        assert re.search(rf"\b{lang}\s*:", translations)

    assert 'id="langSelect"' in html
    assert "Weather" in html or "weather" in html
    assert "Fertilizer Schedule" in html
    assert "AI Recommendations" in html
    assert "NDVI" in html
    assert os.path.isfile(str(REPO_ROOT / "i18n.js"))
