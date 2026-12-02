from fastapi import APIRouter, Query, Depends, HTTPException
from app.core.security import get_current_user, UserToken
from app.services.weather_service import weather_service
from app.utils.response import success_response
from app.weather.openmeteo_client import open_meteo_client

router = APIRouter(prefix="/weather", tags=["Weather Service"])

@router.get("/current", summary="Get real-time weather information")
async def get_current_weather(
    latitude: float = Query(..., ge=-90.0, le=90.0, examples=[12.9716]),
    longitude: float = Query(..., ge=-180.0, le=180.0, examples=[77.5946]),
    current_user: UserToken = Depends(get_current_user)
):
    weather = await weather_service.get_current_weather(latitude, longitude)
    return success_response(data=weather, message="Current weather information retrieved.")

@router.get("/forecast", summary="Get 5-day weather forecast and alerts")
async def get_weather_forecast(
    latitude: float = Query(..., ge=-90.0, le=90.0, examples=[12.9716]),
    longitude: float = Query(..., ge=-180.0, le=180.0, examples=[77.5946]),
    current_user: UserToken = Depends(get_current_user)
):
    forecast = await weather_service.get_weather_forecast(latitude, longitude)
    return success_response(data=forecast, message="5-day weather forecast retrieved.")


# ── Open-Meteo Endpoints (FREE, no API key, no auth required) ──

@router.get("/open-meteo/search", summary="Geocode a location name to coordinates (Open-Meteo)")
async def openmeteo_geocode(
    name: str = Query(..., min_length=2, description="Location name to search for")
):
    """Search for a location name and return lat/lon coordinates using the Open-Meteo Geocoding API."""
    try:
        result = await open_meteo_client.geocode(name)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ConnectionError as e:
        raise HTTPException(status_code=502, detail=str(e))

@router.get("/open-meteo/forecast", summary="Get current weather + 7-day forecast by coordinates (Open-Meteo)")
async def openmeteo_forecast_by_coords(
    lat: float = Query(..., ge=-90.0, le=90.0, description="Latitude"),
    lon: float = Query(..., ge=-180.0, le=180.0, description="Longitude"),
    location: str = Query("", description="Optional display name for the location"),
):
    """Fetch current conditions and 7-day daily forecast from the free Open-Meteo API."""
    try:
        data = await open_meteo_client.get_weather(lat, lon, location)
        return {"success": True, "data": data}
    except ConnectionError as e:
        raise HTTPException(status_code=502, detail=str(e))

@router.get("/open-meteo/location", summary="Get weather by location name (Open-Meteo)")
async def openmeteo_forecast_by_name(
    name: str = Query(..., min_length=2, description="Location name (e.g. 'Mandya', 'Mumbai', 'Tokyo')"),
):
    """Combined geocoding + weather: enter a city/place name, get full weather data back."""
    try:
        data = await open_meteo_client.get_weather_by_location(name)
        return {"success": True, "data": data}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ConnectionError as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/advice", summary="Farm advice rules on live weather, temperature, soil and rain")
async def get_agro_advice(
    lat: float = Query(..., ge=-90.0, le=90.0, description="Latitude"),
    lon: float = Query(..., ge=-180.0, le=180.0, description="Longitude"),
    crop: str = Query("", description="Optional crop name to overlay crop-specific rules"),
):
    """Threshold agronomy rules over Open-Meteo weather + IoT-style soil readings."""
    from app.weather.agro_advice import generate_agro_advisories

    weather = await open_meteo_client.get_weather(lat, lon)

    soil = None
    try:
        from app.services.iot_service import iot_service
        soil = await iot_service.get_latest_readings(lat, lon)
    except Exception:
        pass  # advice engine degrades to weather-only rules

    advice = generate_agro_advisories(weather, soil=soil, crop_type=crop or None)
    return success_response(data=advice, message="Farm advisories generated.")
