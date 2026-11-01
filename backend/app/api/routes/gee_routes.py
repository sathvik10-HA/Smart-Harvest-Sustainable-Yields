"""
FastAPI routes for Google Earth Engine NDVI analysis.

Mounted at /api/v1/gee/ — provides direct GEE-powered endpoints
separate from the existing Agromonitoring-based satellite endpoints.

Endpoints:
    POST  /ndvi               — Run GEE Sentinel-2 NDVI analysis
    GET   /ndvi/timeseries/{farm_id} — NDVI time-series for trend charts
    GET   /status              — Check GEE availability
"""

import datetime
import hashlib
import logging
import math
import random
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.satellite.gee_client import gee_client
from app.core.config import settings

logger = logging.getLogger("smart_harvest.gee_routes")

router = APIRouter(prefix="/gee", tags=["Google Earth Engine"])


# ── Request / Response Schemas ──────────────────────────────────────────


class GEENDVIRequest(BaseModel):
    """Request schema for GEE NDVI analysis."""
    farmId: str = Field(..., description="Farm identifier")
    startDate: Optional[str] = Field(None, description="Start date (YYYY-MM-DD)")
    endDate: Optional[str] = Field(None, description="End date (YYYY-MM-DD)")
    boundary: Optional[list] = Field(
        None, description="Farm boundary coordinates (GeoJSON or list of {lat, lon})"
    )
    maxCloudPct: int = Field(30, description="Maximum cloud coverage percentage")


# ── Synthetic NDVI Generator (fallback when GEE is unavailable) ─────────


def _seed_from_string(s: str) -> int:
    """Deterministic seed from a string so the same farm always gets the same data."""
    return int(hashlib.md5(s.encode()).hexdigest()[:8], 16)


def _generate_synthetic_ndvi(date_str: str, farm_id: str) -> float:
    """
    Generate a realistic NDVI value for a given date & farm.
    Uses seasonal variation + farm-specific offset for deterministic realism.
    """
    seed = _seed_from_string(farm_id)
    rng = random.Random(seed + hash(date_str))

    dt = datetime.datetime.strptime(date_str, "%Y-%m-%d")
    day_of_year = dt.timetuple().tm_yday

    # Seasonal curve: peaks in summer (day ~180), lowest in winter
    seasonal = 0.55 + 0.25 * math.sin(2 * math.pi * (day_of_year - 80) / 365)

    # Farm-specific offset
    farm_offset = (seed % 100) / 500 - 0.1  # ±0.1

    # Random weather noise
    noise = rng.gauss(0, 0.04)

    ndvi = max(0.05, min(0.95, seasonal + farm_offset + noise))
    return round(ndvi, 4)


def _generate_synthetic_timeseries(
    farm_id: str, start_date: str, end_date: str
) -> list:
    """Generate synthetic NDVI timeseries data between two dates."""
    start = datetime.datetime.strptime(start_date, "%Y-%m-%d")
    end = datetime.datetime.strptime(end_date, "%Y-%m-%d")

    timeseries = []
    current = start

    # Sentinel-2 revisit is ~5 days; simulate with 5-7 day intervals
    seed = _seed_from_string(farm_id)
    rng = random.Random(seed)

    while current <= end:
        date_str = current.strftime("%Y-%m-%d")
        mean_ndvi = _generate_synthetic_ndvi(date_str, farm_id)

        # Min/max spread around mean
        spread = rng.uniform(0.05, 0.15)
        min_ndvi = round(max(0.01, mean_ndvi - spread), 4)
        max_ndvi = round(min(0.98, mean_ndvi + spread), 4)

        # Skip some dates to simulate cloud cover
        if rng.random() > 0.15:  # 85% clear-sky acquisition rate
            timeseries.append({
                "date": date_str,
                "mean_ndvi": mean_ndvi,
                "min_ndvi": min_ndvi,
                "max_ndvi": max_ndvi,
            })

        # Next acquisition: 5-7 days
        current += datetime.timedelta(days=rng.randint(4, 7))

    return timeseries


def _generate_synthetic_ndvi_analysis(farm_id: str, start_date: str, end_date: str) -> dict:
    """Generate a full synthetic NDVI analysis result."""
    seed = _seed_from_string(farm_id)
    rng = random.Random(seed)

    # Use the end_date for the "latest" observation
    mean_ndvi = _generate_synthetic_ndvi(end_date, farm_id)
    spread = rng.uniform(0.08, 0.18)
    min_ndvi = round(max(0.01, mean_ndvi - spread * 1.5), 4)
    max_ndvi = round(min(0.98, mean_ndvi + spread), 4)
    std_ndvi = round(spread / 2, 4)

    # Zone classification
    if mean_ndvi >= 0.65:
        healthy_pct = round(min(85, 60 + (mean_ndvi - 0.5) * 80), 1)
        stress_pct = round(max(2, (0.3 - min_ndvi) / max(0.01, max_ndvi - min_ndvi) * 15), 1)
    elif mean_ndvi >= 0.45:
        healthy_pct = round(min(60, 30 + (mean_ndvi - 0.3) * 60), 1)
        stress_pct = round(max(5, (0.3 - min_ndvi) / max(0.01, max_ndvi - min_ndvi) * 25), 1)
    else:
        healthy_pct = round(max(5, mean_ndvi * 30), 1)
        stress_pct = round(min(60, 30 + (0.45 - mean_ndvi) * 80), 1)

    moderate_pct = round(100 - healthy_pct - stress_pct, 1)
    if moderate_pct < 0:
        moderate_pct = 0.0
        healthy_pct = round(100 - stress_pct, 1)

    from app.satellite.ndvi import classify_vegetation_status
    status = classify_vegetation_status(mean_ndvi)

    analysis_id = f"syn_{farm_id}_{datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d%H%M%S')}"

    return {
        "analysisId": analysis_id,
        "farmId": farm_id,
        "meanNDVI": mean_ndvi,
        "minNDVI": min_ndvi,
        "maxNDVI": max_ndvi,
        "stdNDVI": std_ndvi,
        "medianNDVI": mean_ndvi,
        "healthyPercent": healthy_pct,
        "moderatePercent": moderate_pct,
        "stressPercent": stress_pct,
        "observationDate": end_date,
        "status": status,
        "cloudCoverage": round(rng.uniform(2, 18), 2),
        "imageCount": rng.randint(8, 35),
        "satellite": "Sentinel-2 (Synthetic Fallback)",
        "dataSource": "Synthetic (GEE unavailable)",
        "resolution": "10m",
        "bands": "B08 (NIR) & B04 (Red)",
        "tileUrls": {"ndvi": ""},
        "imageUrls": {"ndvi": ""},
        "bbox": None,
        "zones": [
            {
                "label": "Dense Healthy Canopy (NDVI > 0.6)",
                "percentage": healthy_pct,
                "status": "healthy",
                "color": "#4CAF50",
            },
            {
                "label": "Moderate Moisture Stress (NDVI 0.3–0.6)",
                "percentage": moderate_pct,
                "status": "moderate",
                "color": "#FFA726",
            },
            {
                "label": "Chlorophyll Loss / Severe Stress (NDVI < 0.3)",
                "percentage": stress_pct,
                "status": "stress",
                "color": "#EF5350",
            },
        ],
        "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }


# ── GET /status ─────────────────────────────────────────────────────────


@router.get(
    "/status",
    summary="Check Google Earth Engine availability",
)
async def gee_status():
    """Check if GEE is configured and available."""
    available = gee_client.is_available
    return JSONResponse(content={
        "success": True,
        "data": {
            "available": available,
            "fallback_active": not available,
            "project_id": settings.GEE_PROJECT_ID or None,
            "api_key_configured": bool(settings.GEE_API_KEY),
        },
    })


# ── POST /ndvi ──────────────────────────────────────────────────────────


@router.post(
    "/ndvi",
    summary="Run Google Earth Engine Sentinel-2 NDVI analysis",
)
async def run_gee_ndvi(req: GEENDVIRequest):
    """
    Run NDVI analysis using Google Earth Engine Sentinel-2 SR.

    If GEE is unavailable, returns realistic synthetic data so the
    frontend dashboard always has NDVI data to display.
    """
    # Resolve dates
    end_date = req.endDate or datetime.date.today().isoformat()
    start_date = req.startDate or (
        datetime.date.today() - datetime.timedelta(days=90)
    ).isoformat()

    # ── Try real GEE first ──────────────────────────────────────────
    if gee_client.is_available:
        # Resolve boundary
        boundary = req.boundary
        if not boundary:
            try:
                from app.database.firebase_config import db
                if db:
                    farm_doc = db.collection("farms").document(req.farmId).get()
                    if farm_doc.exists:
                        farm_data = farm_doc.to_dict()
                        boundary = farm_data.get("boundary") or farm_data.get("coordinates")
            except Exception as e:
                logger.warning(f"[GEE Routes] Failed to load farm boundary: {e}")

        if not boundary:
            raise HTTPException(
                status_code=400,
                detail="No farm boundary available. Provide boundary in request or add it to the farm in Firestore.",
            )

        # Run GEE NDVI computation
        result = gee_client.compute_ndvi(
            boundary=boundary,
            start_date=start_date,
            end_date=end_date,
            farm_id=req.farmId,
            max_cloud_pct=req.maxCloudPct,
        )

        if result:
            from app.satellite.ndvi import classify_vegetation_status
            status = classify_vegetation_status(result["mean_ndvi"])

            response_data = {
                "analysisId": f"gee_{req.farmId}_{datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d%H%M%S')}",
                "farmId": req.farmId,
                "meanNDVI": result["mean_ndvi"],
                "minNDVI": result["min_ndvi"],
                "maxNDVI": result["max_ndvi"],
                "stdNDVI": result.get("std_ndvi", 0),
                "medianNDVI": result.get("median_ndvi", result["mean_ndvi"]),
                "healthyPercent": result["healthy_percent"],
                "moderatePercent": result["moderate_percent"],
                "stressPercent": result["stress_percent"],
                "observationDate": result["acquisition_date"],
                "status": status,
                "cloudCoverage": result.get("cloud_coverage", 0),
                "imageCount": result.get("image_count", 0),
                "satellite": result["satellite"],
                "dataSource": "Google Earth Engine",
                "resolution": "10m",
                "bands": "B08 (NIR) & B04 (Red)",
                "tileUrls": {"ndvi": result.get("tile_url", "")},
                "imageUrls": {"ndvi": result.get("thumbnail_url", "")},
                "bbox": result.get("bbox"),
                "zones": result["zones"],
                "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            }

            # Store analysis result in Firestore
            try:
                from app.database.firebase_config import db
                if db:
                    db.collection("satellite_history").add({
                        "farm_id": req.farmId,
                        "data_source": "Google Earth Engine",
                        "analysis": response_data,
                        "timestamp": datetime.datetime.now(datetime.timezone.utc),
                    })
            except Exception:
                pass  # Non-critical

            return JSONResponse(content={"success": True, "data": response_data})

    # ── Fallback: synthetic data ────────────────────────────────────
    logger.info(f"[GEE Routes] Using synthetic fallback for farm={req.farmId}")
    response_data = _generate_synthetic_ndvi_analysis(req.farmId, start_date, end_date)

    return JSONResponse(content={"success": True, "data": response_data})


# ── GET /ndvi/timeseries/{farm_id} ──────────────────────────────────────


@router.get(
    "/ndvi/timeseries/{farm_id}",
    summary="Get NDVI time-series from Google Earth Engine",
)
async def get_gee_timeseries(
    farm_id: str,
    start_date: Optional[str] = Query(None, alias="startDate"),
    end_date: Optional[str] = Query(None, alias="endDate"),
    max_cloud_pct: int = Query(30, alias="maxCloudPct"),
):
    """
    Retrieve NDVI time-series data from GEE for trend charts.

    If GEE is unavailable, returns realistic synthetic time-series data
    so the frontend always has chart data.
    """
    # Resolve dates
    end = end_date or datetime.date.today().isoformat()
    start = start_date or (
        datetime.date.today() - datetime.timedelta(days=180)
    ).isoformat()

    # ── Try real GEE first ──────────────────────────────────────────
    if gee_client.is_available:
        boundary = None
        try:
            from app.database.firebase_config import db
            if db:
                farm_doc = db.collection("farms").document(farm_id).get()
                if farm_doc.exists:
                    farm_data = farm_doc.to_dict()
                    boundary = farm_data.get("boundary") or farm_data.get("coordinates")
        except Exception as e:
            logger.warning(f"[GEE Routes] Failed to load farm boundary: {e}")

        if boundary:
            timeseries = gee_client.get_ndvi_timeseries(
                boundary=boundary,
                start_date=start,
                end_date=end,
                farm_id=farm_id,
                max_cloud_pct=max_cloud_pct,
            )

            if timeseries:
                return JSONResponse(content={
                    "success": True,
                    "data": {
                        "farmId": farm_id,
                        "startDate": start,
                        "endDate": end,
                        "dataSource": "Google Earth Engine",
                        "dataPoints": len(timeseries),
                        "timeseries": timeseries,
                    },
                })

    # ── Fallback: synthetic time-series ─────────────────────────────
    logger.info(f"[GEE Routes] Using synthetic timeseries fallback for farm={farm_id}")
    timeseries = _generate_synthetic_timeseries(farm_id, start, end)

    return JSONResponse(content={
        "success": True,
        "data": {
            "farmId": farm_id,
            "startDate": start,
            "endDate": end,
            "dataSource": "Synthetic (GEE unavailable)",
            "dataPoints": len(timeseries),
            "timeseries": timeseries,
        },
    })
