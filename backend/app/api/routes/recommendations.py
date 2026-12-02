from fastapi import APIRouter, Depends
from app.core.security import get_current_user, UserToken
from app.services.recommendation_service import recommendation_service
from app.recommendations.crop_knowledge import get_guidance, resolve_crop, CROP_KNOWLEDGE
from app.utils.response import success_response

router = APIRouter(prefix="/recommendations", tags=["Recommendation Engine"])

@router.get("/farm/{farm_id}", summary="Get decision-support recommendations for a farm")
async def get_farm_recommendation(
    farm_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    recommendations = await recommendation_service.get_farm_recommendation(current_user.uid, farm_id)
    return success_response(data=recommendations, message="Farm recommendations generated successfully.")


@router.get("/crops", summary="List crops covered by the agronomic knowledge base")
async def list_known_crops():
    return success_response(
        data=[{"crop": name, "season": c["season"], "durationDays": c["duration_days"],
               "yieldPotentialTHa": c["yield_potential_t_ha"]}
              for name, c in CROP_KNOWLEDGE.items()],
        message="Crop knowledge base listed."
    )


@router.get("/crop/{crop_type}", summary="Per-crop guidance (water, nutrition, pests, harvest)")
async def get_crop_guidance(crop_type: str):
    canonical = resolve_crop(crop_type)
    if not canonical:
        return success_response(
            data={"crop": crop_type, "known": False},
            message=f"No specific agronomic profile for '{crop_type}' yet — generic advice applies."
        )
    guidance = get_guidance(canonical) or {}
    return success_response(
        data={
            "crop": canonical,
            "known": True,
            "season": guidance.get("season"),
            "durationDays": guidance.get("duration_days"),
            "stages": [{"name": s[0], "startDay": s[1], "endDay": s[2]} for s in guidance.get("stages", [])],
            "waterRequirementMm": guidance.get("water_mm_total"),
            "irrigationIntervalDays": guidance.get("irrigation_interval_days"),
            "criticalStages": guidance.get("critical_stages"),
            "nutritionPlan": guidance.get("npk_per_acre"),
            "stageFertilizer": guidance.get("stage_fertilizer"),
            "pestWatch": guidance.get("pests"),
            "diseaseWatch": guidance.get("diseases"),
            "harvestSigns": guidance.get("harvest_signs"),
            "yieldPotentialTHa": guidance.get("yield_potential_t_ha"),
            "preferredSoilPh": list(guidance.get("soil_ph", [])),
            "disclaimer": "Decision-support ranges based on ICAR/KVK-style packages; follow your local agri-university recommendation."
        },
        message=f"Guidance for {canonical}."
    )
