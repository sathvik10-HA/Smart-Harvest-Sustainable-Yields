from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class FarmReportResponse(BaseModel):
    reportId: str
    farmId: str
    farmName: str
    location: str
    area: float
    cropType: str
    generatedAt: str
    farmDetails: Dict[str, Any]
    cropDetails: List[Dict[str, Any]] = []
    recentDiseaseAnalyses: List[Dict[str, Any]] = []
    latestNDVI: Optional[Dict[str, Any]] = None
    currentWeather: Optional[Dict[str, Any]] = None
    activeWeatherAlerts: List[Dict[str, Any]] = []
    latestRecommendation: Optional[Dict[str, Any]] = None
    summaryObservations: List[str] = []
