from fastapi import APIRouter, Depends
import datetime

from app.database.firebase_config import verify_firebase_token

router = APIRouter(prefix="/reports", tags=["Reports & Analytics"])

@router.get("/summary/{farm_id}")
def get_farm_summary_report(farm_id: str, user: dict = Depends(verify_firebase_token)):
    return {
        "farm_id": farm_id,
        "report_type": "Seasonal Health & Telemetry Summary",
        "generated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "summary": {
            "average_ndvi": 0.74,
            "overall_condition": "Healthy Canopy",
            "total_scans_performed": 8,
            "diseases_flagged": 1,
            "irrigation_compliance": "92%"
        }
    }
