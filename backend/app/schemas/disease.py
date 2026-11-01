from typing import Optional, List
from pydantic import BaseModel, Field


class DiseaseAnalysisResponse(BaseModel):
    analysisId: str
    userId: str
    farmId: Optional[str] = None
    cropId: Optional[str] = None
    crop: str
    prediction: str
    confidence: float
    severity: str
    recommendation: str
    imageUrl: Optional[str] = None
    message: Optional[str] = None
    createdAt: str


class DiseaseHistoryItem(BaseModel):
    analysisId: str
    farmId: Optional[str] = None
    crop: str
    prediction: str
    confidence: float
    severity: str
    imageUrl: Optional[str] = None
    createdAt: str
