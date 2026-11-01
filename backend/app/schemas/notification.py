from typing import Optional
from pydantic import BaseModel, Field


class NotificationResponse(BaseModel):
    notificationId: str
    userId: str
    type: str = Field(..., example="WEATHER_ALERT", description="WEATHER_ALERT, DISEASE_ALERT, CROP_HEALTH_ALERT, RECOMMENDATION, SYSTEM")
    title: str = Field(..., example="Heavy Rain Warning")
    message: str = Field(..., example="Rainfall expected in next 24 hours.")
    severity: str = Field("INFO", example="HIGH", description="INFO, MODERATE, HIGH, CRITICAL")
    read: bool = Field(False, example=False)
    createdAt: str


class NotificationMarkRead(BaseModel):
    read: bool = True
