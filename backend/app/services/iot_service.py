"""
IoT Sensor Simulation Service
==============================
Derives realistic soil and environmental readings from real weather data
(OpenWeatherMap) using agronomic models. No physical sensors required.

Approach
--------
- Soil moisture  → driven by recent rainfall + humidity + evaporation proxy
- Soil temperature → correlated with air temperature (typically 2-4 °C cooler)
- Soil pH        → stable baseline ± small diurnal variation
- Air humidity   → pulled directly from weather API
- Air temperature → pulled directly from weather API
- Soil nitrogen  → stable agronomic baseline with slight drift

All values include small realistic noise so each call looks "live".
"""

import math
import random
import datetime
from typing import Dict, Any

from app.weather.openweather_client import weather_client
from app.core.logging import logger

# ──────────────────────────────────────────────
# Agronomic baselines (Karnataka / tropical India)
# ──────────────────────────────────────────────
BASELINE = {
    "soil_moisture_pct": 65.0,   # % volumetric water content
    "soil_temp_c":       23.5,   # °C
    "soil_ph":           6.7,    # pH units
    "air_humidity_pct":  72.0,   # %
    "air_temp_c":        28.0,   # °C
    "soil_nitrogen_ppm": 235.0,  # ppm (N)
    "soil_phosphorus_ppm": 18.0, # ppm (P) — informational
    "soil_potassium_ppm":  120.0, # ppm (K) — informational
}

# Default farm co-ordinates (Mandya, Karnataka) — used when no farm is supplied
DEFAULT_LAT = 12.5218
DEFAULT_LON = 76.8951


def _noise(scale: float = 1.0) -> float:
    """Tiny Gaussian noise to make readings feel live."""
    return random.gauss(0, scale)


def derive_soil_readings(weather: Dict[str, Any]) -> Dict[str, Any]:
    """
    Derive synthetic-but-agronomically-plausible soil sensor readings
    from a weather data dictionary returned by openweather_client.

    Parameters
    ----------
    weather : dict with keys temperature, humidity, rainfall, weatherCondition

    Returns
    -------
    dict matching the schema expected by the frontend /api/v1/iot/latest
    """
    air_temp   = float(weather.get("temperature", BASELINE["air_temp_c"]))
    humidity   = float(weather.get("humidity",    BASELINE["air_humidity_pct"]))
    rainfall   = float(weather.get("rainfall",    0.0))          # mm last hour
    condition  = weather.get("weatherCondition", "Clear").lower()

    # ── Soil temperature ──────────────────────────────────────────────────────
    # Soil temp lags behind air temp; depth-dampened ≈ air_temp × 0.88 − 1°C
    soil_temp = round(air_temp * 0.88 - 1.0 + _noise(0.3), 1)
    soil_temp = max(10.0, min(45.0, soil_temp))

    # ── Soil moisture ─────────────────────────────────────────────────────────
    # Base = 60 %; rainfall adds up to +20 %; high humidity adds ≤ +5 %
    # dry conditions / heat subtract ≤ −15 %
    rainfall_boost   = min(20.0, rainfall * 4.0)          # 1 mm → +4 %
    humidity_boost   = (humidity - 50.0) * 0.15           # 50 % RH → 0 bonus
    heat_penalty     = max(0.0, (air_temp - 30.0) * 0.8)  # > 30 °C starts drying

    # Rain condition bonus
    if "rain" in condition or "drizzle" in condition:
        rainfall_boost = max(rainfall_boost, 10.0)

    soil_moisture = (
        BASELINE["soil_moisture_pct"]
        + rainfall_boost
        + humidity_boost
        - heat_penalty
        + _noise(1.5)
    )
    soil_moisture = round(max(15.0, min(95.0, soil_moisture)), 1)

    # ── Soil pH ───────────────────────────────────────────────────────────────
    # Rainfall can slightly acidify; dry conditions slightly alkalinize
    ph_drift = -0.02 * rainfall + _noise(0.05)
    soil_ph = round(
        max(4.5, min(8.5, BASELINE["soil_ph"] + ph_drift)),
        1
    )

    # ── Soil Nitrogen ─────────────────────────────────────────────────────────
    # Moderate rainfall leaches N slightly; drought concentrates it
    n_drift = -2.0 * min(rainfall, 5.0) + _noise(4.0)
    soil_nitrogen = round(
        max(40.0, min(450.0, BASELINE["soil_nitrogen_ppm"] + n_drift)),
        0
    )

    # ── Phosphorus & Potassium (stable with small noise) ─────────────────────
    soil_phosphorus = round(
        max(5.0, min(60.0, BASELINE["soil_phosphorus_ppm"] + _noise(1.0))), 1
    )
    soil_potassium = round(
        max(30.0, min(300.0, BASELINE["soil_potassium_ppm"] + _noise(3.0))), 1
    )

    # ── Advisory generation ───────────────────────────────────────────────────
    advisories = _generate_advisories(soil_moisture, soil_temp, soil_ph, soil_nitrogen)

    return {
        "source":              "smart_simulation",
        "derived_from":        "OpenWeatherMap real-time data",
        "timestamp":           datetime.datetime.now(datetime.timezone.utc).isoformat(),
        # Core sensor readings
        "soil_moisture_pct":   soil_moisture,
        "soil_temp_c":         soil_temp,
        "soil_ph":             soil_ph,
        "air_humidity_pct":    round(humidity + _noise(1.0), 1),
        "air_temp_c":          round(air_temp + _noise(0.2), 1),
        # NPK
        "soil_nitrogen_ppm":   soil_nitrogen,
        "soil_phosphorus_ppm": soil_phosphorus,
        "soil_potassium_ppm":  soil_potassium,
        # Context
        "weather_condition":   weather.get("weatherCondition", "Clear"),
        "rainfall_last_hour_mm": rainfall,
        # Advisories
        "advisories":          advisories,
    }


def _generate_advisories(moisture: float, temp: float,
                          ph: float, nitrogen: float) -> list:
    """Generate plain-language soil health advisories."""
    advice = []

    # Moisture
    if moisture < 30:
        advice.append({
            "type": "warning",
            "title": "Critical Moisture Deficit",
            "message": f"Soil moisture at {moisture:.0f}% — immediate irrigation required."
        })
    elif moisture < 50:
        advice.append({
            "type": "caution",
            "title": "Low Soil Moisture",
            "message": f"Moisture at {moisture:.0f}% — schedule irrigation within 24 hours."
        })
    elif moisture > 85:
        advice.append({
            "type": "caution",
            "title": "Waterlogging Risk",
            "message": f"Moisture at {moisture:.0f}% — check drainage to prevent root damage."
        })
    else:
        advice.append({
            "type": "ok",
            "title": "Soil Moisture Optimal",
            "message": f"Moisture at {moisture:.0f}% — within the ideal range for most crops."
        })

    # Temperature
    if temp > 35:
        advice.append({
            "type": "warning",
            "title": "Elevated Soil Temperature",
            "message": f"Soil temp {temp:.1f}°C — mulching recommended to retain moisture."
        })
    elif temp < 12:
        advice.append({
            "type": "caution",
            "title": "Low Soil Temperature",
            "message": f"Soil temp {temp:.1f}°C — cold stress risk; consider row covers."
        })

    # pH
    if ph < 5.5:
        advice.append({
            "type": "warning",
            "title": "Acidic Soil",
            "message": f"pH {ph:.1f} — apply agricultural lime to raise pH toward 6.5."
        })
    elif ph > 7.8:
        advice.append({
            "type": "caution",
            "title": "Alkaline Soil",
            "message": f"pH {ph:.1f} — apply elemental sulfur or acidifying fertilizer."
        })
    else:
        advice.append({
            "type": "ok",
            "title": "Soil pH Balanced",
            "message": f"pH {ph:.1f} — excellent for nutrient uptake."
        })

    # Nitrogen
    if nitrogen < 100:
        advice.append({
            "type": "warning",
            "title": "Nitrogen Deficiency",
            "message": f"N at {nitrogen:.0f} ppm — apply urea or DAP fertilizer urgently."
        })
    elif nitrogen > 350:
        advice.append({
            "type": "caution",
            "title": "Excess Nitrogen",
            "message": f"N at {nitrogen:.0f} ppm — reduce N fertilizer to avoid burn and leaching."
        })

    return advice


class IoTService:
    """
    Service for simulated IoT sensor telemetry.
    Derives values from real weather data so readings feel genuine.
    """

    async def get_latest_readings(
        self,
        lat: float = DEFAULT_LAT,
        lon: float = DEFAULT_LON
    ) -> Dict[str, Any]:
        """
        Fetch current weather and derive soil sensor readings from it.
        Falls back to agronomic baselines if weather API is unavailable.
        """
        try:
            weather = await weather_client.get_current_weather(lat, lon)
            readings = derive_soil_readings(weather)
            logger.info(
                f"[IoTService] Soil readings derived from weather at "
                f"({lat:.4f}, {lon:.4f}): moisture={readings['soil_moisture_pct']}%"
            )
            return readings
        except Exception as exc:
            logger.warning(f"[IoTService] Weather fetch failed, using baseline: {exc}")
            # Return baseline with small noise so it still looks live
            return {
                "source":              "baseline_fallback",
                "derived_from":        "Agronomic baselines (weather unavailable)",
                "timestamp":           datetime.datetime.now(datetime.timezone.utc).isoformat(),
                "soil_moisture_pct":   round(BASELINE["soil_moisture_pct"] + _noise(1.5), 1),
                "soil_temp_c":         round(BASELINE["soil_temp_c"]       + _noise(0.3), 1),
                "soil_ph":             round(BASELINE["soil_ph"]            + _noise(0.05), 1),
                "air_humidity_pct":    round(BASELINE["air_humidity_pct"]  + _noise(1.0), 1),
                "air_temp_c":          round(BASELINE["air_temp_c"]        + _noise(0.2), 1),
                "soil_nitrogen_ppm":   round(BASELINE["soil_nitrogen_ppm"] + _noise(4.0), 0),
                "soil_phosphorus_ppm": round(BASELINE["soil_phosphorus_ppm"] + _noise(1.0), 1),
                "soil_potassium_ppm":  round(BASELINE["soil_potassium_ppm"]  + _noise(3.0), 1),
                "weather_condition":   "Unknown",
                "rainfall_last_hour_mm": 0.0,
                "advisories":          [],
            }


iot_service = IoTService()
