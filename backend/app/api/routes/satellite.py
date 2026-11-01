from fastapi import APIRouter, Depends
from app.core.security import get_current_user, UserToken
from app.schemas.satellite import NDVIAnalysisRequest
from app.services.satellite_service import satellite_service
from app.utils.response import success_response

router = APIRouter(prefix="/satellite", tags=["Satellite NDVI"])

@router.post("/ndvi", summary="Run Sentinel-2 NDVI satellite analysis over farm polygon")
async def run_ndvi_analysis(
    req: NDVIAnalysisRequest,
    current_user: UserToken = Depends(get_current_user)
):
    result = await satellite_service.analyze_farm_ndvi(
        user_id=current_user.uid,
        farm_id=req.farmId,
        start_date=req.startDate,
        end_date=req.endDate
    )
    return success_response(data=result, message="Satellite NDVI analysis calculated successfully.")

@router.get("/history/{farm_id}", summary="Get farm satellite NDVI history")
async def get_ndvi_history(
    farm_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    history = await satellite_service.get_ndvi_history(current_user.uid, farm_id)
    return success_response(data=history, message="NDVI satellite history retrieved.")
