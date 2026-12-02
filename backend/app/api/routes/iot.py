"""
IoT Sensor API Route
====================
Provides the /api/v1/iot/latest endpoint consumed by the frontend
Soil & IoT dashboard. Returns simulated-but-realistic sensor readings
derived from real weather data. No physical hardware required.
"""

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field
from app.services.iot_service import iot_service

router = APIRouter(prefix="/iot", tags=["Soil & IoT Sensors"])


@router.get("/latest")
async def get_latest_sensor_readings(
    lat: float = Query(default=12.5218, description="Farm latitude"),
    lon: float = Query(default=76.8951, description="Farm longitude"),
):
    """
    Returns the latest simulated soil and environmental sensor readings.

    Values are derived in real-time from OpenWeatherMap data using
    agronomic models — no IoT hardware required.

    Query Parameters
    ----------------
    lat : float   Farm latitude  (default: Mandya, Karnataka)
    lon : float   Farm longitude (default: Mandya, Karnataka)

    Response Fields
    ---------------
    - soil_moisture_pct     : Volumetric soil water content (%)
    - soil_temp_c           : Soil temperature at 10 cm depth (°C)
    - soil_ph               : Soil acidity / alkalinity
    - air_humidity_pct      : Ambient relative humidity (%)
    - air_temp_c            : Air temperature (°C)
    - soil_nitrogen_ppm     : Soil nitrogen level (ppm)
    - soil_phosphorus_ppm   : Soil phosphorus (ppm)
    - soil_potassium_ppm    : Soil potassium (ppm)
    - advisories            : List of soil health advisory messages
    - source                : Data provenance label
    """
    return await iot_service.get_latest_readings(lat=lat, lon=lon)


@router.get("/history")
async def get_sensor_history(
    lat: float = Query(default=12.5218),
    lon: float = Query(default=76.8951),
    hours: int = Query(default=24, ge=1, le=168, description="Number of past hours to simulate"),
):
    """
    Returns simulated hourly sensor history for the past N hours.
    Useful for charting trends in the frontend dashboard.
    """
    import datetime
    import random
    import math

    # Generate a realistic 24-hour trend using the service baseline
    from app.services.iot_service import BASELINE, _noise

    now = datetime.datetime.now(datetime.timezone.utc)
    history = []
    for h in range(hours, 0, -1):
        ts = now - datetime.timedelta(hours=h)
        hour_of_day = ts.hour
        # Diurnal variation: temp peaks at 14:00, moisture dips at 15:00
        temp_offset   = 3.0 * math.sin(math.pi * (hour_of_day - 6) / 12)
        moist_offset  = -4.0 * math.sin(math.pi * (hour_of_day - 8) / 14)
        history.append({
            # `ts` is tz-aware, so isoformat() already ends "+00:00". Appending "Z"
            # on top of the offset produced "...+00:00Z", which no JS Date can parse.
            "timestamp":         ts.isoformat(),
            "soil_moisture_pct": round(BASELINE["soil_moisture_pct"] + moist_offset + _noise(1.0), 1),
            "soil_temp_c":       round(BASELINE["soil_temp_c"] + temp_offset + _noise(0.2), 1),
            "air_temp_c":        round(BASELINE["air_temp_c"] + temp_offset + _noise(0.3), 1),
            "air_humidity_pct":  round(BASELINE["air_humidity_pct"] - temp_offset * 1.5 + _noise(1.0), 1),
            "soil_ph":           round(BASELINE["soil_ph"] + _noise(0.04), 1),
            "soil_nitrogen_ppm": round(BASELINE["soil_nitrogen_ppm"] + _noise(3.0), 0),
        })
    return {"hours": hours, "readings": history}


# ── ML Model Endpoints ────────────────────────────────────────────────────────

class SensorPredictRequest(BaseModel):
    soil_moisture: float = Field(..., description="Soil moisture (% or raw sensor value)")
    temperature: float = Field(..., description="Temperature (°C)")
    air_humidity: float = Field(..., description="Relative humidity (%)")


@router.get("/ml/status")
async def get_ml_status():
    """
    Returns the status and metadata for the trained sensor models
    (Random Forest pump classifier, KMeans clustering, Isolation Forest anomaly detector).
    """
    from app.services.sensor_ml_service import sensor_ml_service
    return sensor_ml_service.get_status()


@router.post("/ml/predict")
async def predict_irrigation_and_anomaly(payload: SensorPredictRequest):
    """
    Evaluates sensor readings against:
    - Random Forest: determines if the irrigation pump should be ON or OFF.
    - KMeans: identifies field condition category.
    - Isolation Forest: flags unusual or faulty readings.
    """
    from app.services.sensor_ml_service import sensor_ml_service
    return sensor_ml_service.predict(
        soil_moisture=payload.soil_moisture,
        temperature=payload.temperature,
        air_humidity=payload.air_humidity,
    )


@router.get("/ml/live-decision")
async def get_live_ml_decision(
    lat: float = Query(default=12.5218),
    lon: float = Query(default=76.8951),
):
    """
    Fetches the latest live/simulated telemetry and runs it directly through
    the trained ML models to generate real-time irrigation decisions and anomaly flags.
    """
    from app.services.sensor_ml_service import sensor_ml_service
    telemetry = await iot_service.get_latest_readings(lat=lat, lon=lon)
    ml_eval = sensor_ml_service.predict(
        soil_moisture=telemetry["soil_moisture_pct"],
        temperature=telemetry["air_temp_c"],
        air_humidity=telemetry["air_humidity_pct"],
    )
    return {
        "telemetry": telemetry,
        "ml": ml_eval
    }

