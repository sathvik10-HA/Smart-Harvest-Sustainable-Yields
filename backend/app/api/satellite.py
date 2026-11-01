from fastapi import APIRouter, Depends, HTTPException
import datetime
from app.schemas.schemas import SatelliteAnalysisResponse
from app.database.firebase_config import verify_firebase_token, db
from app.satellite.ndvi_processor import ndvi_processor

router = APIRouter(prefix="/satellite", tags=["Satellite Telemetry"])

@router.get("/ndvi/{farm_id}", response_model=SatelliteAnalysisResponse)
def get_satellite_ndvi(farm_id: str, user: dict = Depends(verify_firebase_token)):
    boundary = [
        {"latitude": 12.9716, "longitude": 77.5946},
        {"latitude": 12.9726, "longitude": 77.5956},
        {"latitude": 12.9736, "longitude": 77.5946}
    ]

    if db:
        try:
            farm_doc = db.collection("farms").document(farm_id).get()
            if farm_doc.exists:
                boundary = farm_doc.to_dict().get("boundary", boundary)
        except Exception:
            pass

    analysis = ndvi_processor.process_field_boundary(boundary, farm_id)

    if db:
        try:
            db.collection("satellite_history").add({
                "farm_id": farm_id,
                "user_id": user["uid"],
                "analysis": analysis,
                "timestamp": datetime.datetime.now(datetime.timezone.utc)
            })
        except Exception:
            pass

    return analysis
