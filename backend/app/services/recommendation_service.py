from typing import Dict, Any, List, Optional
import datetime
from app.services.farm_service import farm_service
from app.services.weather_service import weather_service
from app.database.repositories.analysis_repository import analysis_repo
from app.recommendations.recommendation_engine import recommendation_engine
from app.recommendations.crop_knowledge import get_guidance, growth_stage_for
from app.core.logging import logger


def _days_since_sowing(farm: Dict[str, Any]) -> Optional[int]:
    raw = farm.get("sowingDate") or farm.get("sowing_date")
    if not raw:
        return None
    try:
        sown = datetime.date.fromisoformat(str(raw)[:10])
    except ValueError:
        return None
    return max(0, (datetime.date.today() - sown).days)

class RecommendationService:
    async def get_farm_recommendation(self, user_id: str, farm_id: str) -> Dict[str, Any]:
        try:
            farm = await farm_service.get_farm_by_id(user_id, farm_id)
        except Exception as e:
            logger.warning(f"Farm lookup error: {e}. Using fallback farm metadata.")
            farm = {
                "farmId": farm_id,
                "latitude": 12.5218,
                "longitude": 76.8951,
                "cropType": "Sugarcane",
                "growthStage": "Vegetative"
            }
        
        lat = farm.get("latitude") or 12.5218
        lon = farm.get("longitude") or 76.8951
        crop_type = farm.get("cropType") or farm.get("crop_type") or "Sugarcane"
        growth_stage = farm.get("growthStage") or farm.get("growth_stage") or "Vegetative"

        # When the farm carries a sowing date, derive the real growth stage
        # from the crop calendar instead of trusting the static label.
        days_sown = _days_since_sowing(farm)
        crop_kb = get_guidance(crop_type)
        if days_sown is not None and crop_kb:
            derived = growth_stage_for(crop_type, days_sown)
            if derived:
                growth_stage = derived
                rec_extra: Dict[str, Any] = {
                    "daysSinceSowing": days_sown,
                    "daysToHarvestEstimate": max(0, crop_kb["duration_days"] - days_sown),
                }
            else:
                rec_extra = {}
        else:
            rec_extra = {}

        # Fetch current weather
        try:
            weather_data = await weather_service.get_current_weather(lat, lon)
        except Exception as e:
            logger.warning(f"Weather lookup fallback: {e}")
            weather_data = {"temperature": 28.0, "humidity": 65, "weatherCondition": "Partly Cloudy", "rainfall": 0.0}

        # Fetch recent disease analyses
        try:
            disease_history = await analysis_repo.get_user_disease_history(user_id, farm_id)
            recent_disease = disease_history[-1] if disease_history else None
        except Exception:
            recent_disease = None

        # Fetch recent NDVI analysis
        try:
            ndvi_history = await analysis_repo.get_farm_satellite_history(farm_id)
            recent_ndvi = ndvi_history[-1] if ndvi_history else None
        except Exception:
            recent_ndvi = None

        rec = recommendation_engine.generate_recommendations(
            farm_id=farm_id,
            crop_type=crop_type,
            growth_stage=growth_stage,
            weather_data=weather_data,
            disease_data=recent_disease,
            ndvi_data=recent_ndvi
        )

        try:
            await analysis_repo.save_recommendation(user_id, farm_id, rec)
        except Exception:
            pass

        if rec_extra:
            rec.update(rec_extra)

        return rec


recommendation_service = RecommendationService()
