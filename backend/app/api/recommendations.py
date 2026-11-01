from fastapi import APIRouter, Depends
import datetime
from app.schemas.schemas import RecommendationResponse
from app.database.firebase_config import verify_firebase_token, db
from app.weather.weather_service import weather_service
from app.satellite.ndvi_processor import ndvi_processor
from app.recommendations.engine import recommendation_engine

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])

@router.get("/{farm_id}", response_model=RecommendationResponse)
def get_farm_recommendations(farm_id: str, user: dict = Depends(verify_firebase_token)):
    crop_type = "Rice (Paddy)"
    growth_stage = "Tillering"
    lat = 12.9716
    lon = 77.5946
    boundary = [
        {"latitude": lat, "longitude": lon},
        {"latitude": 12.9726, "longitude": 77.5956},
        {"latitude": 12.9736, "longitude": 77.5946}
    ]

    if db:
        try:
            farm_doc = db.collection("farms").document(farm_id).get()
            if farm_doc.exists:
                data = farm_doc.to_dict()
                crop_type = data.get("crop_type", crop_type)
                growth_stage = data.get("growth_stage", growth_stage)
                b = data.get("boundary", [])
                if b and len(b) > 0:
                    lat = b[0].get("latitude", lat)
                    lon = b[0].get("longitude", lon)
                    boundary = b
        except Exception:
            pass

    weather = weather_service.get_weather(lat, lon)
    satellite = ndvi_processor.process_field_boundary(boundary, farm_id)

    recent_disease = {}
    if db:
        try:
            disease_docs = db.collection("disease_history").where("user_id", "==", user["uid"]).limit(1).get()
            if disease_docs:
                recent_disease = disease_docs[0].to_dict().get("result", {})
        except Exception:
            pass

    recs = recommendation_engine.generate_recommendations(
        crop_type=crop_type,
        growth_stage=growth_stage,
        weather=weather,
        ndvi_stats=satellite["stats"],
        recent_disease=recent_disease
    )
    recs["farm_id"] = farm_id
    return recs
