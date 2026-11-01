from fastapi import APIRouter, Depends, Query
from app.schemas.schemas import WeatherResponse
from app.database.firebase_config import verify_firebase_token
from app.weather.weather_service import weather_service

router = APIRouter(prefix="/weather", tags=["Weather"])

@router.get("", response_model=WeatherResponse)
def get_weather_data(
    lat: float = Query(12.9716, ge=-90, le=90),
    lon: float = Query(77.5946, ge=-180, le=180),
    user: dict = Depends(verify_firebase_token)
):
    return weather_service.get_weather(lat, lon)
