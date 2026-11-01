from typing import Optional
from pydantic import BaseModel, Field


class NDVIAnalysisRequest(BaseModel):
    farmId: str = Field(..., example="farm_123")
    startDate: str = Field("2026-07-01", example="2026-07-01")
    endDate: str = Field("2026-07-31", example="2026-07-31")


class NDVIAnalysisResponse(BaseModel):
    analysisId: str
    farmId: str
    meanNDVI: float = Field(..., example=0.68)
    minNDVI: float = Field(..., example=0.32)
    maxNDVI: float = Field(..., example=0.84)
    observationDate: str = Field(..., example="2026-07-15")
    status: str = Field(..., example="Healthy", description="Healthy, Moderate, Stressed, Severe Stress")
    cloudCoverage: Optional[float] = Field(0.05, example=0.05)
    createdAt: str
