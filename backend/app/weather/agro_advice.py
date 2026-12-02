"""
Farm advice rules engine over live weather + soil sensor data.

Layered on top of the Open-Meteo client and the IoT soil service: raw
measurements become actionable field guidance (irrigation, spraying windows,
drainage, soil amendments, heat/cold stress) with severity levels the UI can
colour-code. Rules are threshold-based agronomy — transparent and tunable —
rather than an opaque model.
"""

from typing import Any, Dict, List, Optional

from app.core.logging import logger


def _advice(kind: str, severity: str, title: str, detail: str, action: str) -> Dict[str, str]:
    return {"kind": kind, "severity": severity, "title": title, "detail": detail, "action": action}


def generate_agro_advisories(
    weather: Dict[str, Any],
    soil: Optional[Dict[str, Any]] = None,
    crop_type: Optional[str] = None,
) -> Dict[str, Any]:
    """Build the advice list + overall status from live readings."""
    advisories: List[Dict[str, str]] = []

    current = weather.get("current") or {}
    forecast = weather.get("forecast") or []
    temp = float(current.get("temperature") or 27.0)
    humidity = float(current.get("humidity") or 50.0)
    wind = float(current.get("windSpeed") or 0.0)
    condition = str(current.get("condition") or "Clear")

    rain_next_3d = sum(float(f.get("precipitationSum") or 0.0) for f in forecast[:3])
    rain_week = sum(float(f.get("precipitationSum") or 0.0) for f in forecast[:7])
    tmax_week = max((float(f.get("temperatureMax") or 0.0) for f in forecast), default=temp)
    tmin_week = min((float(f.get("temperatureMin") or 99.0) for f in forecast), default=temp)

    soil = soil or {}
    moisture = soil.get("soil_moisture_pct")
    soil_temp = soil.get("soil_temperature_c")
    ph = soil.get("soil_ph")
    nitrogen = soil.get("nitrogen_ppm") or soil.get("n_ppm")
    phosphorus = soil.get("phosphorus_ppm") or soil.get("p_ppm")
    potassium = soil.get("potassium_ppm") or soil.get("k_ppm")

    # ── Irrigation vs rain ──
    if moisture is not None and float(moisture) < 22 and rain_next_3d < 5:
        advisories.append(_advice(
            "irrigation", "warning", "Irrigate soon",
            f"Soil moisture at {float(moisture):.0f}% with only {rain_next_3d:.0f} mm rain expected in 3 days.",
            "Run a full irrigation cycle within 24-48 hours; prioritise flowering plots."))
    elif moisture is not None and float(moisture) > 60 and rain_week > 40:
        advisories.append(_advice(
            "irrigation", "info", "Hold irrigation",
            f"Soil moisture {float(moisture):.0f}% and {rain_week:.0f} mm rain forecast this week.",
            "Skip scheduled irrigation; check outlet channels so roots stay aerated."))
    elif rain_next_3d >= 25:
        advisories.append(_advice(
            "drainage", "warning", "Heavy rain coming",
            f"{rain_next_3d:.0f} mm forecast in the next 3 days.",
            "Clear field drains before the rain; postpone urea top-dressing until soil surface dries."))
    elif moisture is None and rain_week < 8 and tmax_week > 34:
        advisories.append(_advice(
            "irrigation", "warning", "Dry and hot spell",
            f"Only {rain_week:.0f} mm rain this week with peaks near {tmax_week:.0f}°C.",
            "Irrigate at dawn or dusk every 2-3 days to protect the canopy."))

    # ── Spraying window ──
    if wind > 20:
        advisories.append(_advice(
            "spraying", "danger", "No-spray conditions",
            f"Wind speed {wind:.0f} km/h causes drift and poor coverage.",
            "Postpone foliar sprays; protect neighbouring crops and water channels."))
    elif rain_next_3d >= 20:
        advisories.append(_advice(
            "spraying", "warning", "Spray window closing",
            f"{rain_next_3d:.0f} mm rain in 3 days will wash off contact sprays.",
            "Apply any protective fungicide/insecticide in the next dry 24 h window, or wait after the rain."))
    elif humidity > 80 and temp > 25:
        advisories.append(_advice(
            "spraying", "info", "Fungal disease pressure high",
            f"Relative humidity {humidity:.0f}% at {temp:.0f}°C favours blights and rusts.",
            "Scout lower leaf canopy; keep a recommended fungicide ready for preventive spray."))
    else:
        advisories.append(_advice(
            "spraying", "success", "Good spraying window",
            f"Calm ({wind:.0f} km/h), dry conditions with low rain run-off risk.",
            "Ideal for foliar nutrients and targeted sprays — apply in the early morning."))

    # ── Temperature stress ──
    if tmax_week >= 38:
        advisories.append(_advice(
            "temperature", "danger", "Heat stress risk",
            f"Weekday peaks up to {tmax_week:.0f}°C.",
            "Mulch beds, irrigate pre-dawn, and shade nursery trays; pollination is vulnerable above 38°C."))
    if tmin_week <= 10:
        advisories.append(_advice(
            "temperature", "warning", "Cold stress risk",
            f"Night lows down to {tmin_week:.0f}°C.",
            "Light evening irrigation raises canopy temperature; cover high-value nurseries."))

    # ── Soil chemistry ──
    if ph is not None:
        if float(ph) < 5.5:
            advisories.append(_advice(
                "soil", "warning", "Acidic soil",
                f"Soil pH {float(ph):.1f} locks up phosphorus and micronutrients.",
                "Apply agricultural lime 100-200 kg/acre after harvest; prefer ammoniacal N sources."))
        elif float(ph) > 8.0:
            advisories.append(_advice(
                "soil", "warning", "Alkaline soil",
                f"Soil pH {float(ph):.1f} induces zinc/iron chlorosis.",
                "Add gypsum and organic matter; chelated micronutrient sprays correct greening faster."))
    if nitrogen is not None and float(nitrogen) < 120:
        advisories.append(_advice(
            "soil", "warning", "Low nitrogen",
            f"Soil N {float(nitrogen):.0f} ppm is below the medium threshold (~180 ppm).",
            "Top-dress urea per crop package at the next stage; split doses to limit leaching losses."))
    if phosphorus is not None and float(phosphorus) < 10:
        advisories.append(_advice(
            "soil", "info", "Low phosphorus",
            f"Soil P {float(phosphorus):.0f} ppm is low.",
            "Band-place DAP near the root zone — broadcasting into firm soil is poorly taken up."))
    if potassium is not None and float(potassium) < 80:
        advisories.append(_advice(
            "soil", "info", "Low potassium",
            f"Soil K {float(potassium):.0f} ppm limits grain/fruit filling.",
            "Apply MOP 20-25 kg/acre at booting/fruit-set; avoid competing with high Mg fertilisers."))

    # ── Soil temperature germination check ──
    if soil_temp is not None and float(soil_temp) < 16:
        advisories.append(_advice(
            "sowing", "info", "Cool seedbed",
            f"Soil temperature {float(soil_temp):.1f}°C slows germination.",
            "Delay direct seeding of warm-season crops until the seedbed warms, or use seedlings."))

    # ── Crop-specific steering from the knowledge base ──
    if crop_type:
        try:
            from app.recommendations.crop_knowledge import get_guidance
            kb = get_guidance(crop_type)
            if kb and rain_week > 0.25 * kb["water_mm_total"] and rain_week > 60:
                advisories.append(_advice(
                    "crop", "success", f"{crop_type}: rain covers demand",
                    f"{rain_week:.0f} mm this week vs a full-season demand of {kb['water_mm_total']} mm.",
                    "Shift irrigation to the scheduled interval only; watch critical stages listed in the crop plan."))
        except Exception as e:
            logger.debug(f"[AgroAdvice] crop overlay skipped: {e}")

    if not advisories:
        advisories.append(_advice(
            "general", "success", "All clear",
            "Weather and soil parameters are within safe ranges for field operations.",
            "Continue routine scouting and scheduled inputs."))

    severity_rank = {"danger": 2, "warning": 1, "info": 0, "success": 0}
    status = "attention" if any(severity_rank[a["severity"]] >= 2 for a in advisories) else (
        "caution" if any(severity_rank[a["severity"]] == 1 for a in advisories) else "good")

    advisories.sort(key=lambda a: -severity_rank[a["severity"]])

    return {
        "status": status,
        "summary": {
            "temperatureC": round(temp, 1),
            "condition": condition,
            "humidityPct": round(humidity, 0),
            "windKmh": round(wind, 1),
            "rainNext3dMm": round(rain_next_3d, 1),
            "rainWeekMm": round(rain_week, 1),
            "weekMaxC": round(tmax_week, 1),
            "weekMinC": round(tmin_week, 1),
            "soilMoisturePct": round(float(moisture), 1) if moisture is not None else None,
            "soilPh": round(float(ph), 1) if ph is not None else None,
        },
        "advisories": advisories,
    }
