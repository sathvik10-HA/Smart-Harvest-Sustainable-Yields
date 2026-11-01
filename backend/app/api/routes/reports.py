from fastapi import APIRouter, Depends
from app.core.security import get_current_user, UserToken
from app.services.report_service import report_service
from app.utils.response import success_response

router = APIRouter(prefix="/reports", tags=["Farm Reports"])

@router.get("/farm/{farm_id}", summary="Generate comprehensive farm intelligence report")
async def get_farm_report(
    farm_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    report = await report_service.generate_farm_report(current_user.uid, farm_id)
    return success_response(data=report, message="Farm report generated successfully.")
