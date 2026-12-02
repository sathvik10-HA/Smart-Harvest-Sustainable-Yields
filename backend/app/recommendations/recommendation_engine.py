import uuid
import datetime
from typing import Dict, Any, Optional
from app.recommendations.irrigation import generate_irrigation_recommendation
from app.recommendations.fertilizer import generate_fertilizer_recommendation
from app.recommendations.disease_advice import generate_disease_advice
from app.recommendations.crop_knowledge import (
    get_guidance,
    resolve_crop,
    STAGE_FALLBACKS,
)


def _stage_advice_for(crop: Dict[str, Any], growth_stage: str) -> str:
    """Stage-specific fertilizer note, matched loosely then via keyword buckets."""
    table = crop.get("stage_fertilizer", {})
    stage_l = (growth_stage or "").lower()
    for name, note in table.items():
        if name.lower() in stage_l or stage_l in name.lower():
            return note
    # Loose bucket match (e.g. "Tillering" inside "Vegetative / Tillering")
    for word in stage_l.replace("/", " ").split():
        for name, note in table.items():
            if word and word in name.lower():
                return note
    for keyword, bucket in (("flower", "Flowering"), ("fruit", "Reproductive"),
                            ("grain", "Reproductive"), ("ripe", "Maturity"),
                            ("harvest", "Maturity")):
        if keyword in stage_l and bucket in table:
            return table[bucket]
    return STAGE_FALLBACKS.get("Vegetative")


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

        # Crop-specific guidance from the agronomic knowledge base
        crop = get_guidance(crop_type)
        crop_guidance: Optional[Dict[str, Any]] = None
        if crop:
            canonical = resolve_crop(crop_type)
            crop_guidance = {
                "crop": canonical,
                "season": crop["season"],
                "durationDays": crop["duration_days"],
                "currentStage": growth_stage,
                "stageAdvice": _stage_advice_for(crop, growth_stage),
                "waterRequirementMm": crop["water_mm_total"],
                "irrigationIntervalDays": crop["irrigation_interval_days"],
                "criticalStages": crop["critical_stages"],
                "nutritionPlan": crop["npk_per_acre"],
                "pestWatch": crop["pests"],
                "diseaseWatch": crop["diseases"],
                "harvestSigns": crop["harvest_signs"],
                "yieldPotentialTHa": crop["yield_potential_t_ha"],
                "preferredSoilPh": list(crop["soil_ph"]),
            }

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
            "cropGuidance": crop_guidance,
            "disclaimer": "Decision-support recommendation based on satellite, weather, and AI vision model data.",
            "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat()
        }


recommendation_engine = RecommendationEngine()
