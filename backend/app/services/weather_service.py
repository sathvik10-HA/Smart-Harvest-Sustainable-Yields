from typing import Dict, Any, List
from app.weather.openweather_client import weather_client
from app.weather.weather_alerts import generate_weather_alerts
from app.utils.validators import validate_lat_lng

class WeatherService:
    async def get_current_weather(self, lat: float, lon: float) -> Dict[str, Any]:
        validate_lat_lng(lat, lon)
        weather_data = await weather_client.get_current_weather(lat, lon)
        alerts = generate_weather_alerts(weather_data)
        weather_data["alerts"] = alerts
        return weather_data

    async def get_weather_forecast(self, lat: float, lon: float) -> Dict[str, Any]:
        validate_lat_lng(lat, lon)
        current = await weather_client.get_current_weather(lat, lon)
        forecast_items = await weather_client.get_forecast(lat, lon)
        alerts = generate_weather_alerts(current)

        return {
            "location": current["location"],
            "latitude": lat,
            "longitude": lon,
            "current": current,
            "alerts": alerts,
            "forecast": forecast_items
        }


weather_service = WeatherService()
