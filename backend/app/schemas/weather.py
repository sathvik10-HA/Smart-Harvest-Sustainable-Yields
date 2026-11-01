from typing import Optional, List
from pydantic import BaseModel, Field


class WeatherData(BaseModel):
    location: str = Field(..., example="Mandya, India")
    latitude: float = Field(..., example=12.9716)
    longitude: float = Field(..., example=77.5946)
    temperature: float = Field(..., example=28.5)
    humidity: float = Field(..., example=75.0)
    windSpeed: float = Field(..., example=12.4)
    rainfall: float = Field(..., example=5.2)
    weatherCondition: str = Field(..., example="Rainy")
    description: str = Field(..., example="Light intensity shower rain")
    timestamp: str


class WeatherAlert(BaseModel):
    alertType: str = Field(..., example="HEAVY_RAIN")
    severity: str = Field(..., example="HIGH", description="LOW, MODERATE, HIGH, EXTREME")
    message: str = Field(..., example="Heavy rainfall is expected. Consider postponing irrigation.")


class ForecastItem(BaseModel):
    date: str
    temperatureMax: float
    temperatureMin: float
    humidity: float
    rainfallProbability: float
    condition: str


class WeatherForecastResponse(BaseModel):
    location: str
    latitude: float
    longitude: float
    current: WeatherData
    alerts: List[WeatherAlert] = []
    forecast: List[ForecastItem] = []
