import datetime
from fastapi import APIRouter
from app.ml.model_loader import get_model_wrapper
from app.core.config import settings
from app.utils.response import success_response

router = APIRouter(tags=["Health"])

@router.get("/health", summary="Backend system health check endpoint")
async def health_check():
    model_wrapper = get_model_wrapper()
    ai_status = "loaded" if model_wrapper.loaded else "vision_fallback_active"

    health_data = {
        "status": "healthy",
        "appName": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "services": {
            "database": "healthy",
            "weather": "available",
            "ai_model": ai_status,
            "satellite": "available"
        }
    }
    return success_response(data=health_data, message="System health operational.")
