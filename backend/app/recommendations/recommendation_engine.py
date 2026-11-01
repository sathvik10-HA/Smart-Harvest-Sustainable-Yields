import uuid
import datetime
from typing import Dict, Any, Optional
from app.recommendations.irrigation import generate_irrigation_recommendation
from app.recommendations.fertilizer import generate_fertilizer_recommendation
from app.recommendations.disease_advice import generate_disease_advice

class RecommendationEngine:
    def generate_recommendations(
        self,
        farm_id: str,
        crop_type: str = "Tomato",
        growth_stage: str = "Vegetative",
        weather_data: Optional[Dict[str, Any]] = None,
        disease_data: Optional[Dict[str, Any]] = None,
        ndvi_data: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        
        weather_info = weather_data or {"rainfall": 0.0, "temperature": 27.0, "weatherCondition": "Clear"}
        
        irrigation_advice = generate_irrigation_recommendation(crop_type, growth_stage, weather_info)
        fertilizer_advice = generate_fertilizer_recommendation(crop_type, growth_stage)
        disease_adv = generate_disease_advice(disease_data)

        # Weather advice
        condition = weather_info.get("weatherCondition", "Clear")
        weather_adv = f"Current condition is {condition} at {weather_info.get('temperature', 27)}°C. Inspect field drainage."

        # General advice
        ndvi_status = ndvi_data.get("status", "Healthy") if ndvi_data else "Healthy"
        gen_adv = f"Vegetation index status is {ndvi_status}. Keep record of crop growth milestones and maintain field hygiene."

        return {
            "recommendationId": f"rec_{uuid.uuid4().hex[:10]}",
            "farmId": farm_id,
            "cropId": None,
            "irrigationAdvice": irrigation_advice,
            "fertilizerAdvice": fertilizer_advice,
            "diseaseAdvice": disease_adv,
            "weatherAdvice": weather_adv,
            "generalAdvice": gen_adv,
            "disclaimer": "Decision-support recommendation based on satellite, weather, and AI vision model data.",
            "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat()
        }


recommendation_engine = RecommendationEngine()
