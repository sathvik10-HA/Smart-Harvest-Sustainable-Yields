from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field, field_validator


# ============================================================
# LOCATION
# ============================================================

class LatLngPointSchema(BaseModel):
    latitude: float = Field(
        ...,
        ge=-90,
        le=90,
        description="Latitude in decimal degrees",
    )

    longitude: float = Field(
        ...,
        ge=-180,
        le=180,
        description="Longitude in decimal degrees",
    )


# ============================================================
# FARM
# ============================================================

class FarmCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)

    crop_type: str = Field(
        ...,
        min_length=1,
        max_length=100,
    )

    growth_stage: Optional[str] = Field(
        default="Vegetative",
        max_length=50,
    )

    boundary: List[LatLngPointSchema] = Field(
        ...,
        min_length=3,
        description="Minimum 3 GPS points required for a farm boundary",
    )

    area_hectares: Optional[float] = Field(
        default=None,
        gt=0,
        description="Farm area in hectares",
    )

    sowing_date: Optional[str] = None

    state: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    district: Optional[str] = Field(
        default=None,
        max_length=100,
    )

    taluk: Optional[str] = Field(
        default=None,
        max_length=100,
    )

    village: Optional[str] = Field(
        default=None,
        max_length=150,
    )

    pincode: Optional[str] = Field(
        default=None,
        min_length=6,
        max_length=6,
    )

    notes: Optional[str] = Field(
        default=None,
        max_length=1000,
    )


class FarmResponse(BaseModel):
    id: str
    user_id: str

    name: str
    crop_type: str
    growth_stage: str

    boundary: List[LatLngPointSchema]

    area_hectares: float

    sowing_date: Optional[str] = None

    state: Optional[str] = None
    district: Optional[str] = None
    taluk: Optional[str] = None
    village: Optional[str] = None
    pincode: Optional[str] = None

    notes: Optional[str] = None

    created_at: Optional[Any] = None


# ============================================================
# DISEASE DETECTION
# ============================================================

class DiseaseRecommendationSchema(BaseModel):
    preventive_actions: List[str] = Field(
        default_factory=list
    )

    chemical_treatment: Optional[str] = None

    organic_treatment: Optional[str] = None


class DiseaseDiagnosisResponse(BaseModel):
    crop: str

    predicted_disease: str

    is_healthy: bool

    confidence: float = Field(
        ...,
        ge=0,
        le=1,
        description="AI confidence from 0 to 1",
    )

    severity: str

    confidence_warning: bool

    message: Optional[str] = None

    recommendation: DiseaseRecommendationSchema

    analysis_timestamp: datetime


# ============================================================
# WEATHER
# ============================================================

class WeatherAlertSchema(BaseModel):
    type: str
    message: str
    severity: str


class WeatherForecastSchema(BaseModel):
    date: str

    temp_min: float
    temp_max: float

    description: str

    icon: str

    rain_probability: float = Field(
        ...,
        ge=0,
        le=100,
    )

    humidity: float = Field(
        ...,
        ge=0,
        le=100,
    )


class WeatherResponse(BaseModel):
    temperature: float

    feels_like: float

    humidity: float = Field(
        ...,
        ge=0,
        le=100,
    )

    wind_speed: float = Field(
        ...,
        ge=0,
    )

    wind_direction: str

    rainfall: float = Field(
        ...,
        ge=0,
    )

    condition: str

    condition_icon: str

    uv_index: float = Field(
        ...,
        ge=0,
    )

    visibility: int = Field(
        ...,
        ge=0,
    )

    pressure: float = Field(
        ...,
        ge=0,
    )

    location_name: str

    alerts: List[WeatherAlertSchema] = Field(
        default_factory=list
    )

    forecast: List[WeatherForecastSchema] = Field(
        default_factory=list
    )


# ============================================================
# SATELLITE / NDVI
# ============================================================

class NdviZoneSchema(BaseModel):
    label: str

    percentage: float = Field(
        ...,
        ge=0,
        le=100,
    )

    status: str

    color: str


class NdviStatsSchema(BaseModel):
    mean_ndvi: float = Field(
        ...,
        ge=-1,
        le=1,
    )

    min_ndvi: float = Field(
        ...,
        ge=-1,
        le=1,
    )

    max_ndvi: float = Field(
        ...,
        ge=-1,
        le=1,
    )

    healthy_percent: float = Field(
        ...,
        ge=0,
        le=100,
    )

    moderate_percent: float = Field(
        ...,
        ge=0,
        le=100,
    )

    stress_percent: float = Field(
        ...,
        ge=0,
        le=100,
    )


class SatelliteAnalysisResponse(BaseModel):
    farm_id: str

    satellite: str

    acquisition_date: str

    stats: NdviStatsSchema

    zones: List[NdviZoneSchema] = Field(
        default_factory=list
    )

    data_source: str

    resolution: str

    analyzed_at: datetime


# ============================================================
# FARMING RECOMMENDATIONS
# ============================================================

class FarmingRecommendationSchema(BaseModel):
    category: str

    title: str

    message: str

    priority: str

    icon: str

    action_label: Optional[str] = None


class RecommendationResponse(BaseModel):
    farm_id: str

    crop_type: str

    growth_stage: str

    irrigation_advice: List[FarmingRecommendationSchema] = Field(
        default_factory=list
    )

    fertilizer_advice: List[FarmingRecommendationSchema] = Field(
        default_factory=list
    )

    pest_advice: List[FarmingRecommendationSchema] = Field(
        default_factory=list
    )

    general_advice: List[FarmingRecommendationSchema] = Field(
        default_factory=list
    )

    overall_health_status: str

    risk_level: int = Field(
        ...,
        ge=0,
        le=100,
    )

    generated_at: datetime