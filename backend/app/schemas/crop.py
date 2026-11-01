from typing import Optional
from pydantic import BaseModel, Field


class CropBase(BaseModel):
    cropName: str = Field(..., example="Roma Tomato")
    cropType: str = Field(..., example="Tomato")
    variety: Optional[str] = Field(None, example="Hybrid-21")
    sowingDate: str = Field(..., example="2026-06-15")
    growthStage: str = Field("Vegetative", example="Vegetative", description="Seedling, Vegetative, Flowering, Fruiting, Harvesting")
    expectedHarvestDate: Optional[str] = Field(None, example="2026-10-15")


class CropCreate(CropBase):
    farmId: str = Field(..., example="farm_123")


class CropUpdate(BaseModel):
    cropName: Optional[str] = None
    cropType: Optional[str] = None
    variety: Optional[str] = None
    sowingDate: Optional[str] = None
    growthStage: Optional[str] = None
    expectedHarvestDate: Optional[str] = None


class CropResponse(CropBase):
    cropId: str
    farmId: str
    createdAt: str

    class Config:
        from_attributes = True
