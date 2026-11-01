from typing import List, Dict, Any

HEAVY_RAIN_THRESHOLD_MM = 15.0  # mm rainfall
HIGH_TEMP_THRESHOLD_C = 36.0    # deg Celsius
STRONG_WIND_THRESHOLD_KMH = 30.0 # km/h

def generate_weather_alerts(current_weather: Dict[str, Any]) -> List[Dict[str, Any]]:
    alerts = []
    temp = current_weather.get("temperature", 25.0)
    rainfall = current_weather.get("rainfall", 0.0)
    wind = current_weather.get("windSpeed", 10.0)
    humidity = current_weather.get("humidity", 60.0)

    if rainfall >= HEAVY_RAIN_THRESHOLD_MM:
        alerts.append({
            "alertType": "HEAVY_RAIN",
            "severity": "HIGH",
            "message": f"Heavy rainfall ({rainfall} mm/h) expected. Consider postponing irrigation and ensuring field drainage."
        })
    elif rainfall > 5.0:
        alerts.append({
            "alertType": "MODERATE_RAIN",
            "severity": "MODERATE",
            "message": f"Moderate precipitation ({rainfall} mm/h) observed. Natural soil moisture replenished."
        })

    if temp >= HIGH_TEMP_THRESHOLD_C:
        alerts.append({
            "alertType": "HIGH_TEMPERATURE",
            "severity": "HIGH",
            "message": f"High temperature alert ({temp}°C). Inspect crops for heat stress and ensure morning irrigation if needed."
        })

    if wind >= STRONG_WIND_THRESHOLD_KMH:
        alerts.append({
            "alertType": "STRONG_WIND",
            "severity": "MODERATE",
            "message": f"Strong winds ({wind} km/h) detected. Delay foliar spray operations to prevent spray drift."
        })

    if rainfall == 0.0 and humidity < 35.0 and temp > 32.0:
        alerts.append({
            "alertType": "LOW_RAINFALL",
            "severity": "MODERATE",
            "message": "Dry conditions with low humidity. Monitor crop transpiration and soil dryness."
        })

    return alerts
