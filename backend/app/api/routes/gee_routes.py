"""
FastAPI routes for Google Earth Engine NDVI analysis.

Mounted at /api/v1/gee/ — provides direct GEE-powered endpoints
separate from the existing Agromonitoring-based satellite endpoints.

Endpoints:
    POST  /ndvi                    — Run GEE Sentinel-2 NDVI analysis
    GET   /ndvi/timeseries/{farm_id} — NDVI time-series for trend charts
    GET   /ndvi/season/{farm_id}   — last-year vs this-year comparison
    GET   /status                  — Check GEE availability
"""

import datetime
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.satellite.gee_client import gee_client
from app.services.boundary_store import resolve_boundary
from app.services.ndvi_history_service import (
    record_analysis,
    record_timeseries,
    season_comparison,
    synthetic_timeseries,
)
from app.core.security import get_current_user, UserToken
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


def _synthetic_analysis(farm_id: str, start_date: str, end_date: str) -> dict:
    """Deterministic seasonal-model analysis built from the shared generator,
    so the synthetic snapshot and the time-series fallback always agree."""
    points = synthetic_timeseries(farm_id, start_date, end_date)
    mean_ndvi = points[-1]["mean_ndvi"] if points else 0.55
    spread = 0.12
    min_ndvi = round(max(0.01, mean_ndvi - spread * 1.5), 4)
    max_ndvi = round(min(0.98, mean_ndvi + spread), 4)

    from app.satellite.ndvi import classify_vegetation_status
    status = classify_vegetation_status(mean_ndvi)

    # Zone shares estimated from the observed spread (same rules as the GEE path)
    ndvi_range = max(max_ndvi - min_ndvi, 0.01)
    if mean_ndvi >= 0.65:
        healthy_pct = round(min(85, 60 + (mean_ndvi - 0.5) * 80), 1)
        stress_pct = round(max(2, (0.3 - min_ndvi) / ndvi_range * 15), 1)
    elif mean_ndvi >= 0.45:
        healthy_pct = round(min(60, 30 + (mean_ndvi - 0.3) * 60), 1)
        stress_pct = round(max(5, (0.3 - min_ndvi) / ndvi_range * 25), 1)
    else:
        healthy_pct = round(max(5, mean_ndvi * 30), 1)
        stress_pct = round(min(60, 30 + (0.45 - mean_ndvi) * 80), 1)
    moderate_pct = round(max(0.0, 100 - healthy_pct - stress_pct), 1)

    return {
        "analysisId": f"syn_{farm_id}_{datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d%H%M%S')}",
        "farmId": farm_id,
        "meanNDVI": mean_ndvi,
        "minNDVI": min_ndvi,
        "maxNDVI": max_ndvi,
        "stdNDVI": round(spread / 2, 4),
        "medianNDVI": mean_ndvi,
        "healthyPercent": healthy_pct,
        "moderatePercent": moderate_pct,
        "stressPercent": stress_pct,
        "observationDate": end_date,
        "status": status,
        "cloudCoverage": 8.0,
        "imageCount": len(points),
        "satellite": "Sentinel-2 (Seasonal Model)",
        "dataSource": "Synthetic (GEE unavailable)",
        "resolution": "10m",
        "bands": "B08 (NIR) & B04 (Red)",
        "tileUrls": {"ndvi": ""},
        "imageUrls": {"ndvi": ""},
        "bbox": None,
        "zones": [
            {"label": "Dense Healthy Canopy (NDVI > 0.6)", "percentage": healthy_pct, "status": "healthy", "color": "#4CAF50"},
            {"label": "Moderate Moisture Stress (NDVI 0.3–0.6)", "percentage": moderate_pct, "status": "moderate", "color": "#FFA726"},
            {"label": "Chlorophyll Loss / Severe Stress (NDVI < 0.3)", "percentage": stress_pct, "status": "stress", "color": "#EF5350"},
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
async def run_gee_ndvi(
    req: GEENDVIRequest,
    current_user: UserToken = Depends(get_current_user),
):
    """
    Run NDVI analysis using Google Earth Engine Sentinel-2 SR.

    If GEE is unavailable, returns deterministic seasonal-model data so the
    frontend dashboard always has NDVI data to display. Either way the result
    is recorded in the satellite history that reports and the chatbot read.
    """
    # Resolve dates
    end_date = req.endDate or datetime.date.today().isoformat()
    start_date = req.startDate or (
        datetime.date.today() - datetime.timedelta(days=90)
    ).isoformat()

    # ── Try real GEE first ──────────────────────────────────────────
    if gee_client.is_available:
        # Boundary precedence: request body, then the saved parcel geometry
        # (file store → farm document), which is what the field map writes.
        boundary = req.boundary or await resolve_boundary(req.farmId)

        if not boundary:
            raise HTTPException(
                status_code=400,
                detail="No farm boundary available. Trace the parcel on the Field Map, provide a boundary in the request, or add it to the farm record.",
            )

        # Run GEE NDVI computation (per-polygon stats with SCL cloud masking)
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
                "boundary": boundary if isinstance(boundary, dict) else None,
                "zones": result["zones"],
                "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            }

            await record_analysis(current_user.uid, req.farmId, response_data)
            return JSONResponse(content={"success": True, "data": response_data})

    # ── Fallback: deterministic seasonal model ────────────────────────
    logger.info(f"[GEE Routes] Using synthetic fallback for farm={req.farmId}")
    response_data = _synthetic_analysis(req.farmId, start_date, end_date)
    await record_analysis(current_user.uid, req.farmId, response_data)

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
    current_user: UserToken = Depends(get_current_user),
):
    """
    Retrieve NDVI time-series data from GEE for trend charts.

    If GEE is unavailable, returns deterministic seasonal-model time-series
    so the frontend always has chart data. Observations are persisted so the
    season comparison and yield model can reason over real history.
    """
    # Resolve dates
    end = end_date or datetime.date.today().isoformat()
    start = start_date or (
        datetime.date.today() - datetime.timedelta(days=180)
    ).isoformat()

    # ── Try real GEE first ──────────────────────────────────────────
    if gee_client.is_available:
        boundary = await resolve_boundary(farm_id)
        if boundary:
            timeseries = gee_client.get_ndvi_timeseries(
                boundary=boundary,
                start_date=start,
                end_date=end,
                farm_id=farm_id,
                max_cloud_pct=max_cloud_pct,
            )

            if timeseries:
                await record_timeseries(current_user.uid, farm_id, timeseries, "Google Earth Engine")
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

    # ── Fallback: deterministic seasonal model ───────────────────────
    logger.info(f"[GEE Routes] Using synthetic timeseries fallback for farm={farm_id}")
    timeseries = synthetic_timeseries(farm_id, start, end)
    await record_timeseries(current_user.uid, farm_id, timeseries, "Synthetic (seasonal model)")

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


# ── GET /ndvi/season/{farm_id} ──────────────────────────────────────────


@router.get(
    "/ndvi/season/{farm_id}",
    summary="Last-year vs this-year NDVI comparison for a field",
)
async def get_season_comparison(
    farm_id: str,
    window_days: int = Query(180, alias="windowDays", ge=30, le=365),
    current_user: UserToken = Depends(get_current_user),
):
    """
    Compare the current season's NDVI against the same calendar window one
    year back. Uses 730 days of real GEE observations when configured and the
    deterministic seasonal model otherwise, so the chart is always populated.
    """
    data = await season_comparison(farm_id, user_id=current_user.uid, window_days=window_days)
    return JSONResponse(content={"success": True, "data": data})
