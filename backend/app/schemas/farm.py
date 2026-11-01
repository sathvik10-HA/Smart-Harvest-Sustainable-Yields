from typing import Optional, List, Dict, Any, Literal
from pydantic import BaseModel, Field, field_validator


class GeoJSONPolygon(BaseModel):
    type: Literal["Polygon"] = "Polygon"
    coordinates: List[List[List[float]]] = Field(
        ...,
        example=[[[76.8940, 12.5210], [76.8970, 12.5210], [76.8970, 12.5240], [76.8940, 12.5240], [76.8940, 12.5210]]]
    )


class FieldBoundary(BaseModel):
    farm_id: str = Field(..., example="farm_123")
    geometry: GeoJSONPolygon
    farmName: Optional[str] = Field(None, example="Mandya Paddy Field")
    cropType: Optional[str] = Field(None, example="Rice")


class FieldBoundaryResponse(BaseModel):
    status: str = "saved"
    farm_id: str
    geometry: Dict[str, Any]
    area_hectares: float
    area_acres: float
    perimeter_meters: float
    message: str = "Field boundary processed and saved successfully."


class GeoPolygon(BaseModel):
    type: str = Field("Polygon", example="Polygon")
    coordinates: List[List[List[float]]] = Field(..., example=[[[77.59, 12.97], [77.60, 12.97], [77.60, 12.98], [77.59, 12.98], [77.59, 12.97]]])


class FarmBase(BaseModel):
    farmName: str = Field(..., example="Green Acres Farm")
    location: str = Field(..., example="Mandya, Karnataka")
    latitude: float = Field(..., ge=-90.0, le=90.0, example=12.9716)
    longitude: float = Field(..., ge=-180.0, le=180.0, example=77.5946)
    boundary: Optional[Dict[str, Any]] = Field(
        default_factory=lambda: {"type": "Polygon", "coordinates": []},
        example={"type": "Polygon", "coordinates": [[[77.59, 12.97], [77.60, 12.97], [77.60, 12.98], [77.59, 12.98], [77.59, 12.97]]]}
    )
    area: float = Field(..., gt=0, example=2.5, description="Area in acres or hectares")
    cropType: str = Field(..., example="Tomato")
    sowingDate: Optional[str] = Field(None, example="2026-06-15")
    expectedHarvestDate: Optional[str] = Field(None, example="2026-10-15")

    @field_validator("latitude")
    def validate_latitude(cls, v):
        if not (-90.0 <= v <= 90.0):
            raise ValueError("Latitude must be between -90 and 90 degrees")
        return v

    @field_validator("longitude")
    def validate_longitude(cls, v):
        if not (-180.0 <= v <= 180.0):
            raise ValueError("Longitude must be between -180 and 180 degrees")
        return v


class FarmCreate(FarmBase):
    pass


class FarmUpdate(BaseModel):
    farmName: Optional[str] = None
    location: Optional[str] = None
    latitude: Optional[float] = Field(None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(None, ge=-180.0, le=180.0)
    boundary: Optional[Dict[str, Any]] = None
    area: Optional[float] = Field(None, gt=0)
    cropType: Optional[str] = None
    sowingDate: Optional[str] = None
    expectedHarvestDate: Optional[str] = None


class FarmResponse(FarmBase):
    farmId: str
    userId: str
    createdAt: str
    updatedAt: str

    class Config:
        from_attributes = True
