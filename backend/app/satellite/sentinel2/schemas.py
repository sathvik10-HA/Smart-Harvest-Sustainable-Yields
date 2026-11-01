"""
Pydantic schemas for the Sentinel-2 processing API endpoints.
"""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


# ── Request Models ──────────────────────────────────────────────────────

class PolygonGeometry(BaseModel):
    """GeoJSON Polygon geometry."""
    type: str = Field("Polygon", description="Must be 'Polygon'")
    coordinates: List[List[List[float]]] = Field(
        ...,
        description="GeoJSON coordinates: [[[lon, lat], ...]]",
        example=[[[76.89, 12.52], [76.90, 12.52], [76.90, 12.53], [76.89, 12.53], [76.89, 12.52]]]
    )


class PointLocation(BaseModel):
    """A lat/lon point with a buffer radius."""
    lat: float = Field(..., ge=-90, le=90, description="Latitude in decimal degrees", example=12.525)
    lon: float = Field(..., ge=-180, le=180, description="Longitude in decimal degrees", example=76.895)
    buffer_m: float = Field(500.0, gt=0, le=50000, description="Buffer radius in metres", example=500)


class SentinelProcessRequest(BaseModel):
    """
    Request body for POST /api/v1/sentinel/process.

    Provide either a GeoJSON polygon OR a lat/lon point.
    If neither is given, the full tile is processed (no clipping).
    """
    field_id: str = Field(..., min_length=1, max_length=100, description="Unique field identifier", example="farm_42")
    polygon: Optional[PolygonGeometry] = Field(None, description="GeoJSON Polygon to clip the NDVI raster")
    point: Optional[PointLocation] = Field(None, description="Lat/lon point — will be buffered into a square polygon")
    safe_dir: Optional[str] = Field(None, description="Override SAFE directory path (uses server default if omitted)")


# ── Response Models ─────────────────────────────────────────────────────

class SentinelNDVIStats(BaseModel):
    """NDVI statistics for valid (cloud-free) pixels."""
    mean_ndvi: Optional[float] = Field(None, example=0.682)
    min_ndvi: Optional[float] = Field(None, example=0.12)
    max_ndvi: Optional[float] = Field(None, example=0.91)
    std_ndvi: Optional[float] = Field(None, example=0.15)
    median_ndvi: Optional[float] = Field(None, example=0.71)
    valid_pixel_count: int = Field(..., example=450000)
    total_pixel_count: int = Field(..., example=500000)
    valid_pixel_percentage: float = Field(..., example=90.0)


class RasterBounds(BaseModel):
    """Geographic bounding box of the output raster."""
    left: float
    bottom: float
    right: float
    top: float


class SentinelProcessResponse(BaseModel):
    """Response from POST /api/v1/sentinel/process."""
    field_id: str
    stats: SentinelNDVIStats
    cloud_masked_percentage: float = Field(..., example=8.5)
    ndvi_geotiff_url: str = Field(..., description="URL to download the NDVI GeoTIFF")
    ndvi_preview_url: str = Field(..., description="URL to the NDVI PNG preview image")
    crs: str = Field(..., example="EPSG:32643")
    bounds: RasterBounds
    safe_product: str = Field(..., example="S2B_MSIL2A_20260810T050649_N0512_R019_T43PHR_20260810T085431.SAFE")
    processing_time_sec: float = Field(..., example=12.5)
    processed_at: str


class SentinelStatsResponse(BaseModel):
    """Response from GET /api/v1/sentinel/statistics/{field_id}."""
    field_id: str
    stats: SentinelNDVIStats
    cloud_masked_percentage: Optional[float] = None
    safe_product: Optional[str] = None
    processed_at: Optional[str] = None
