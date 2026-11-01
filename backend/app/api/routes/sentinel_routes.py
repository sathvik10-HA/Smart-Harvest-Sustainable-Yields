"""
FastAPI routes for Sentinel-2 Level-2A local processing.

Mounted at /api/v1/sentinel/ — separate from the existing
Agromonitoring-based /api/v1/satellite/ endpoints.

Endpoints:
    POST  /process            — Run full Sentinel-2 NDVI pipeline
    GET   /ndvi/{field_id}    — Retrieve cached NDVI outputs for a field
    GET   /statistics/{field_id} — Retrieve NDVI statistics only
"""

import os
import json
import logging
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse

from app.satellite.sentinel2.processor import Sentinel2Processor, Sentinel2ProcessorError
from app.satellite.sentinel2.schemas import (
    SentinelProcessRequest,
    SentinelProcessResponse,
    SentinelStatsResponse,
    SentinelNDVIStats,
    RasterBounds,
)
from app.core.config import settings

logger = logging.getLogger("smart_harvest.sentinel2")

router = APIRouter(prefix="/sentinel", tags=["Sentinel-2 Local Processing"])

# Singleton processor instance
_processor = Sentinel2Processor()

# In-memory result cache (keyed by field_id).
# In production, replace with a database-backed store.
_results_cache: dict = {}


def _resolve_safe_dir(override: Optional[str] = None) -> str:
    """Resolve the SAFE directory path from override, config, or default."""
    if override and os.path.isdir(override):
        return override

    configured = settings.SENTINEL_SAFE_DIR
    if configured:
        # If configured value is relative, resolve from the backend root
        if not os.path.isabs(configured):
            base = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))
            configured = os.path.join(base, configured)
        if os.path.isdir(configured):
            # Look for a .SAFE subfolder inside the configured directory
            for entry in os.listdir(configured):
                if entry.endswith(".SAFE") and os.path.isdir(os.path.join(configured, entry)):
                    return os.path.join(configured, entry)
            # Maybe the configured path IS the .SAFE directory
            if configured.endswith(".SAFE"):
                return configured

    raise Sentinel2ProcessorError(
        f"Sentinel-2 SAFE directory not found. "
        f"Set SENTINEL_SAFE_DIR in your .env or provide safe_dir in the request. "
        f"Searched: {configured or '(not configured)'}"
    )


def _resolve_output_dir() -> str:
    """Resolve the output directory path."""
    configured = settings.SENTINEL_OUTPUT_DIR
    if not os.path.isabs(configured):
        base = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))
        configured = os.path.join(base, configured)
    os.makedirs(configured, exist_ok=True)
    return configured


def _build_urls(result: dict) -> dict:
    """Convert local file paths to static-served URLs."""
    base_url = "/static/sentinel_output"
    result["ndvi_geotiff_url"] = f"{base_url}/{result['ndvi_geotiff_filename']}"
    result["ndvi_preview_url"] = f"{base_url}/{result['ndvi_preview_filename']}"
    return result


# ── POST /process ───────────────────────────────────────────────────────

@router.post(
    "/process",
    summary="Process Sentinel-2 L2A product and compute NDVI",
    response_model=SentinelProcessResponse,
)
async def process_sentinel(req: SentinelProcessRequest):
    """
    Run the full Sentinel-2 NDVI processing pipeline.

    Accepts an optional GeoJSON polygon or lat/lon point to clip the
    output to a farm field. If neither is provided, the full tile is
    processed.

    The SAFE directory is resolved from:
      1. ``safe_dir`` in the request body (highest priority)
      2. ``SENTINEL_SAFE_DIR`` environment variable / config
    """
    try:
        safe_dir = _resolve_safe_dir(req.safe_dir)
    except Sentinel2ProcessorError as e:
        raise HTTPException(status_code=404, detail=str(e))

    # Build polygon from request
    polygon = None
    if req.polygon is not None:
        polygon = req.polygon.model_dump()
    elif req.point is not None:
        polygon = _processor.point_to_polygon(
            req.point.lat, req.point.lon, req.point.buffer_m
        )

    output_dir = _resolve_output_dir()

    try:
        result = _processor.process(
            safe_dir=safe_dir,
            polygon=polygon,
            field_id=req.field_id,
            output_dir=output_dir,
        )
    except Sentinel2ProcessorError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        logger.exception(f"Sentinel-2 processing failed: {e}")
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

    # Add URLs and cache
    result = _build_urls(result)
    _results_cache[req.field_id] = result

    return JSONResponse(content={"success": True, "data": result})


# ── GET /ndvi/{field_id} ────────────────────────────────────────────────

@router.get(
    "/ndvi/{field_id}",
    summary="Get processed NDVI GeoTIFF URL and preview for a field",
)
async def get_ndvi(field_id: str):
    """
    Return the cached NDVI GeoTIFF URL, PNG preview URL, bounds, and
    statistics for a previously processed field.

    Returns 404 if the field has not been processed yet.
    """
    if field_id not in _results_cache:
        # Check if output files exist on disk
        output_dir = _resolve_output_dir()
        import glob
        tiffs = sorted(glob.glob(os.path.join(output_dir, f"ndvi_{field_id}_*.tif")))
        pngs = sorted(glob.glob(os.path.join(output_dir, f"ndvi_{field_id}_*.png")))

        if tiffs and pngs:
            return JSONResponse(content={
                "success": True,
                "data": {
                    "field_id": field_id,
                    "ndvi_geotiff_url": f"/static/sentinel_output/{os.path.basename(tiffs[-1])}",
                    "ndvi_preview_url": f"/static/sentinel_output/{os.path.basename(pngs[-1])}",
                    "message": "Found on disk. Run POST /process for full statistics."
                }
            })

        raise HTTPException(
            status_code=404,
            detail=f"No processed NDVI data found for field_id='{field_id}'. "
                   f"Run POST /api/v1/sentinel/process first."
        )

    cached = _results_cache[field_id]
    return JSONResponse(content={
        "success": True,
        "data": {
            "field_id": cached["field_id"],
            "ndvi_geotiff_url": cached["ndvi_geotiff_url"],
            "ndvi_preview_url": cached["ndvi_preview_url"],
            "crs": cached["crs"],
            "bounds": cached["bounds"],
            "stats": cached["stats"],
            "processed_at": cached["processed_at"],
        }
    })


# ── GET /statistics/{field_id} ──────────────────────────────────────────

@router.get(
    "/statistics/{field_id}",
    summary="Get NDVI statistics for a processed field",
)
async def get_statistics(field_id: str):
    """
    Return NDVI statistics (mean, min, max, std, median, valid pixel %)
    for a previously processed field.

    Returns 404 if the field has not been processed yet.
    """
    if field_id not in _results_cache:
        raise HTTPException(
            status_code=404,
            detail=f"No statistics found for field_id='{field_id}'. "
                   f"Run POST /api/v1/sentinel/process first."
        )

    cached = _results_cache[field_id]
    return JSONResponse(content={
        "success": True,
        "data": {
            "field_id": cached["field_id"],
            "stats": cached["stats"],
            "cloud_masked_percentage": cached.get("cloud_masked_percentage"),
            "safe_product": cached.get("safe_product"),
            "processed_at": cached.get("processed_at"),
        }
    })
