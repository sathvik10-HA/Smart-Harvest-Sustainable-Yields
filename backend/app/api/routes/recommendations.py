from fastapi import APIRouter, Depends
from app.core.security import get_current_user, UserToken
from app.services.recommendation_service import recommendation_service
from app.utils.response import success_response

router = APIRouter(prefix="/recommendations", tags=["Recommendation Engine"])

@router.get("/farm/{farm_id}", summary="Get decision-support recommendations for a farm")
async def get_farm_recommendation(
    farm_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    recommendations = await recommendation_service.get_farm_recommendation(current_user.uid, farm_id)
    return success_response(data=recommendations, message="Farm recommendations generated successfully.")
