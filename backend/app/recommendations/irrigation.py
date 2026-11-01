from typing import Dict, Any

def generate_irrigation_recommendation(crop_type: str, growth_stage: str, weather_data: Dict[str, Any]) -> str:
    rainfall = weather_data.get("rainfall", 0.0)
    temp = weather_data.get("temperature", 25.0)
    condition = weather_data.get("weatherCondition", "").lower()

    if rainfall >= 10.0 or "rain" in condition:
        return "Rain is expected or recently recorded in your area. Postpone artificial irrigation to prevent root waterlogging."

    if temp > 34.0 and rainfall == 0.0:
        return f"High ambient temperature ({temp}°C) detected during {growth_stage} stage. Perform morning drip irrigation (approx 15-20 L/m²)."

    if growth_stage.lower() in ["flowering", "fruiting"]:
        return f"Critical {growth_stage} stage for {crop_type}. Maintain moderate regular moisture. Irrigate in early morning to minimize evaporation."

    return f"Standard irrigation schedule recommended for {crop_type} at {growth_stage} stage based on current weather forecast."
