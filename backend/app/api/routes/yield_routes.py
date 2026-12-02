"""
Yield prediction API.

* ``POST /yield/predict/{farm_id}`` — predicts season yield from live field
  evidence: latest NDVI window, weather (rainfall + temperature), soil sensor
  readings and the farm's crop/area.
* ``PUT  /yield/record/{farm_id}`` — stores the actual harvested yield. The
  feature row is saved alongside so the model refits itself on real evidence
  once a few records exist.
* ``GET  /yield/history/{farm_id}`` — every recorded/predicted season for the
  field (feeds the year-over-year chart).
* ``GET  /yield/model`` — model card (features, training R², mode).
"""

import datetime
import uuid
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.logging import logger
from app.core.security import get_current_user, UserToken
from app.ml.yield_predictor import FEATURES, get_yield_model, model_card
from app.services.farm_service import farm_service
from app.utils.response import success_response

router = APIRouter(prefix="/yield", tags=["Yield Prediction"])

YIELD_COLL = "yield_history"


class YieldRecordRequest(BaseModel):
    actualTHa: float = Field(..., ge=0.01, le=500, description="Harvested tonnes per hectare")
    season: Optional[str] = Field(None, description="Label, e.g. Kharif 2026")


def _season_label() -> str:
    month = datetime.date.today().month
    if 6 <= month <= 10:
        return "Kharif"
    if 11 <= month or month <= 2:
        return "Rabi"
    return "Summer"


async def _collect_features(farm_id: str, user_id: str) -> Dict[str, Any]:
    """Assemble model features + context from farm, satellite, weather and soil stores."""
    context: Dict[str, Any] = {"farmId": farm_id, "sources": []}

    # Farm identity (crop, area, location)
    try:
        farm = await farm_service.get_farm_by_id(user_id, farm_id)
    except Exception:
        farm = {}
    crop_type = farm.get("cropType") or farm.get("crop_type") or "Maize"
    lat = farm.get("latitude") or 12.5218
    lon = farm.get("longitude") or 76.8951
    area_ha = float(farm.get("areaHectares") or farm.get("area_ha") or
                    (float(farm.get("areaAcres") or farm.get("area_acres") or 2.0) / 2.471) or 2.0)
    context.update({"cropType": crop_type, "areaHectares": round(area_ha, 3),
                    "farmName": farm.get("farmName") or farm.get("name")})
    context["sources"].append("farm")

    from app.ml.yield_predictor import CROP_KNOWLEDGE, resolve_crop
    canonical = resolve_crop(crop_type)
    profile = CROP_KNOWLEDGE.get(canonical or "")

    features: Dict[str, float] = {}

    # 1. Vegetation: mean & peak NDVI across the current season
    try:
        from app.services.ndvi_history_service import season_comparison
        season = await season_comparison(farm_id, user_id=user_id, window_days=150)
        features["mean_ndvi"] = float(season["thisYear"]["meanNdvi"])
        pts = season["thisYear"]["points"] or [{"mean_ndvi": features["mean_ndvi"]}]
        features["peak_ndvi"] = float(max(p.get("mean_ndvi", 0) for p in pts))
        context["ndvi"] = {"meanNdvi": features["mean_ndvi"], "peakNdvi": features["peak_ndvi"],
                           "dataSource": season.get("dataSource"),
                           "lastYearMeanNdvi": season["lastYear"]["meanNdvi"],
                           "deltaMean": season.get("deltaMean")}
        context["sources"].append("ndvi")
    except Exception as e:
        logger.warning(f"[YieldRoutes] NDVI context failed, using neutral vigour: {e}")
        features["mean_ndvi"] = 0.55
        features["peak_ndvi"] = 0.70

    # 2. Water: seasonal rainfall demand proxy from Open-Meteo history + forecast
    try:
        from app.weather.openmeteo_client import open_meteo_client
        weather = await open_meteo_client.get_weather(lat, lon)
        current = weather.get("current") or {}
        forecast = weather.get("forecast") or []
        features["mean_temp_c"] = float(current.get("temperature") or 27.0)
        week_rain = sum(float(f.get("precipitationSum") or 0.0) for f in forecast)
        # Scale the 7-day total to a whole season as a live proxy
        demand = float(profile["water_mm_total"]) if profile else 500.0
        features["rainfall_mm"] = float(max(50.0, min(demand * 1.6,
                                                 week_rain * (demand / 120.0) + demand * 0.55)))
        context["weather"] = {"currentTempC": features["mean_temp_c"],
                              "condition": current.get("condition"),
                              "forecastRain7dMm": round(week_rain, 1)}
        context["sources"].append("weather")
    except Exception as e:
        logger.warning(f"[YieldRoutes] Weather context failed, assuming adequate rain: {e}")
        features["mean_temp_c"] = 26.0
        features["rainfall_mm"] = float(profile["water_mm_total"]) if profile else 500.0

    # 3. Soil: pH and nitrogen proxy from the IoT/soil service
    try:
        from app.services.iot_service import iot_service
        readings = await iot_service.get_latest_readings(lat, lon)
        features["soil_ph"] = float(readings.get("soil_ph") or 6.8)
        n_ppm = float(readings.get("nitrogen_ppm") or readings.get("n_ppm") or 0.0)
        # ppm N -> kg N/ha over ~0.2 m depth (bulk density ~1.4)
        features["nitrogen_kg_ha"] = round(n_ppm * 1.4 * 0.2 * 10.0 / 10.0, 1) if n_ppm else 60.0
        context["soil"] = {"ph": features["soil_ph"], "nitrogenKgHa": features["nitrogen_kg_ha"],
                           "moisturePct": readings.get("soil_moisture_pct")}
        context["sources"].append("soil")
    except Exception as e:
        logger.warning(f"[YieldRoutes] Soil context failed, using neutral defaults: {e}")
        features["soil_ph"] = 6.8
        features["nitrogen_kg_ha"] = 60.0

    return {"features": features, "context": context, "crop_type": crop_type,
            "area_ha": area_ha, "potential": float(profile["yield_potential_t_ha"]) if profile else 3.0}


@router.get("/model", summary="Yield model card")
async def yield_model_card():
    return success_response(data=model_card(), message="Yield model metadata.")


@router.post("/predict/{farm_id}", summary="Predict season yield for a farm")
async def predict_yield(
    farm_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    bundle = await _collect_features(farm_id, current_user.uid)
    model = get_yield_model()
    prediction = model.predict(bundle["crop_type"], bundle["features"])

    est_t = prediction["predictedYieldTHa"]
    prediction["predictedTotalTonnes"] = round(est_t * bundle["area_ha"], 2)
    prediction["areaHectares"] = bundle["area_ha"]

    # Persist the estimate so history charts have the "predicted" series
    doc = {
        "farmId": farm_id,
        "userId": current_user.uid,
        "kind": "prediction",
        "season": _season_label(),
        "crop": prediction["crop"],
        "features": {f: bundle["features"][f] for f in FEATURES},
        "predictedTHa": est_t,
        "potentialTHa": prediction["potentialTHa"],
        "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    try:
        from app.database.firestore import firestore_db
        await firestore_db.create_document(YIELD_COLL, f"yp_{farm_id}_{uuid.uuid4().hex[:8]}", doc)
    except Exception as e:
        logger.warning(f"[YieldRoutes] Prediction persist failed: {e}")

    return success_response(
        data={"prediction": prediction, "evidence": bundle["context"],
              "model": model_card()},
        message="Yield prediction generated."
    )


@router.put("/record/{farm_id}", summary="Record actual harvested yield (trains the model)")
async def record_actual_yield(
    farm_id: str,
    req: YieldRecordRequest,
    current_user: UserToken = Depends(get_current_user)
):
    bundle = await _collect_features(farm_id, current_user.uid)
    doc = {
        "farmId": farm_id,
        "userId": current_user.uid,
        "kind": "actual",
        "season": req.season or _season_label(),
        "crop": bundle["crop_type"],
        "features": {f: bundle["features"][f] for f in FEATURES},
        "actualTHa": req.actualTHa,
        "potential_t_ha": bundle["potential"],
        "areaHectares": bundle["area_ha"],
        "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    try:
        from app.database.firestore import firestore_db
        doc_id = f"ya_{farm_id}_{uuid.uuid4().hex[:8]}"
        await firestore_db.create_document(YIELD_COLL, doc_id, doc)
    except Exception as e:
        logger.warning(f"[YieldRoutes] Actual yield persist failed: {e}")

    # Refit the model on every recorded harvest (blended with priors)
    refit_note = "model unchanged (needs >= 3 recorded seasons)"
    try:
        from app.database.firestore import firestore_db
        history = await firestore_db.query_documents(YIELD_COLL, [("farmId", "==", farm_id)])
        all_actuals = await firestore_db.query_documents(YIELD_COLL, [("kind", "==", "actual")])
        model = get_yield_model()
        model.refit([d for d in all_actuals if d.get("actualTHa") is not None])
        refit_note = f"model refit ({model.mode}) on {model.samples} rows, R2={model.train_r2}"
    except Exception as e:
        logger.warning(f"[YieldRoutes] Refit skipped: {e}")

    return success_response(data={"recorded": doc, "training": refit_note},
                            message="Actual yield recorded.")


@router.get("/history/{farm_id}", summary="Yield predictions and records for a farm")
async def yield_history(farm_id: str, current_user: UserToken = Depends(get_current_user)):
    docs: List[Dict[str, Any]] = []
    try:
        from app.database.firestore import firestore_db
        docs = await firestore_db.query_documents(YIELD_COLL, [("farmId", "==", farm_id)])
    except Exception as e:
        logger.warning(f"[YieldRoutes] History read failed: {e}")
    docs = sorted(docs, key=lambda d: str(d.get("createdAt") or ""))
    seasons = [
        {
            "season": d.get("season"),
            "crop": d.get("crop"),
            "kind": d.get("kind"),
            "predictedTHa": d.get("predictedTHa"),
            "actualTHa": d.get("actualTHa"),
            "potentialTHa": d.get("potential_t_ha") or d.get("potentialTHa"),
            "createdAt": d.get("createdAt"),
        }
        for d in docs
    ]
    return success_response(data={"farmId": farm_id, "seasons": seasons,
                                  "count": len(seasons)},
                            message="Yield history fetched.")
