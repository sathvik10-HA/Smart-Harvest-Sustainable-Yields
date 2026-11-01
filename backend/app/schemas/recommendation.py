from typing import Optional, List
from pydantic import BaseModel, Field


class RecommendationResponse(BaseModel):
    recommendationId: str
    farmId: str
    cropId: Optional[str] = None
    irrigationAdvice: str = Field(..., example="Rain is expected within 24 hours. Consider postponing irrigation.")
    fertilizerAdvice: str = Field(..., example="Apply balanced NPK (19:19:19) at vegetative stage.")
    diseaseAdvice: str = Field(..., example="Monitor leaf undersides for fungal spores.")
    weatherAdvice: str = Field(..., example="Ensure proper farm drainage prior to expected heavy rainfall.")
    generalAdvice: str = Field(..., example="Maintain field sanitation and check soil moisture manually.")
    disclaimer: str = Field("Decision-support recommendation based on weather, crop stage, and AI analysis.", example="Decision-support recommendation")
    createdAt: str
