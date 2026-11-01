"""
Google Earth Engine (GEE) Client for Smart Harvest.

Provides real Sentinel-2 NDVI satellite data via Google Earth Engine.
Handles:
  - GEE authentication (service account or API key)
  - Sentinel-2 SR image collection filtering & cloud masking
  - Server-side NDVI computation on GEE infrastructure
  - NDVI statistics (mean, min, max, std, median)
  - Map tile URL generation for frontend Leaflet overlay
  - Thumbnail/preview PNG generation
  - NDVI time-series for trend analysis

Fallback: If GEE is unavailable, callers should fall back to
Agromonitoring or simulation.
"""

import datetime
import logging
from typing import Dict, Any, Optional, List

from app.core.config import settings

logger = logging.getLogger("smart_harvest.gee")

# ── GEE initialisation (lazy) ──────────────────────────────────────────

_ee = None          # Earth Engine module (lazy-loaded)
_ee_ready = False   # Whether init succeeded


def _ensure_ee():
    """Lazily import and initialise the Earth Engine API."""
    global _ee, _ee_ready

    if _ee_ready:
        return True

    try:
        import ee as earth_engine
        _ee_module = earth_engine
    except ImportError:
        logger.error("[GEE] earthengine-api is not installed. Run: pip install earthengine-api")
        return False

    # Attempt initialisation
    try:
        project_id = settings.GEE_PROJECT_ID or None

        # Try service account first
        if settings.GEE_SERVICE_ACCOUNT:
            credentials = earth_engine.ServiceAccountCredentials(
                settings.GEE_SERVICE_ACCOUNT, key_data=None
            )
            earth_engine.Initialize(credentials=credentials, project=project_id)
        elif settings.GEE_API_KEY:
            # Use API key with high-volume endpoint
            earth_engine.Initialize(
                project=project_id,
                opt_url="https://earthengine-highvolume.googleapis.com",
            )
        else:
            # Default credentials (Application Default Credentials)
            earth_engine.Initialize(project=project_id)

        global _ee
        _ee = earth_engine
        _ee_ready = True
        logger.info(f"[GEE] Earth Engine initialised (project={project_id or 'default'})")
        return True

    except Exception as e:
        logger.warning(f"[GEE] Failed to initialise Earth Engine: {e}")
        return False


# ── Sentinel-2 Constants ────────────────────────────────────────────────

S2_COLLECTION = "COPERNICUS/S2_SR_HARMONIZED"

# SCL classes to mask (cloud, shadow, snow, etc.)
SCL_MASK_VALUES = [0, 1, 2, 3, 8, 9, 10, 11]


# ── Cloud Masking ───────────────────────────────────────────────────────

def _mask_s2_clouds(image):
    """
    Mask clouds and cloud shadows from a Sentinel-2 SR image
    using the Scene Classification Layer (SCL).
    """
    ee = _ee
    scl = image.select("SCL")

    # Build mask: True for valid pixels
    mask = ee.Image.constant(1)
    for cls_val in SCL_MASK_VALUES:
        mask = mask.And(scl.neq(cls_val))

    return image.updateMask(mask).divide(10000)


# ── NDVI Computation ────────────────────────────────────────────────────

def _add_ndvi(image):
    """Add an NDVI band to a Sentinel-2 image: (B8 - B4) / (B8 + B4)."""
    ndvi = image.normalizedDifference(["B8", "B4"]).rename("NDVI")
    return image.addBands(ndvi)


# ── GEE Polygon Helpers ────────────────────────────────────────────────

def _make_ee_polygon(boundary_coords: List[List[float]]):
    """
    Convert a list of [lon, lat] coordinate pairs to an ee.Geometry.Polygon.
    Ensures the ring is closed.
    """
    ee = _ee
    coords = list(boundary_coords)
    if coords and coords[0] != coords[-1]:
        coords.append(coords[0])
    return ee.Geometry.Polygon([coords])


def _boundary_to_coords(boundary) -> List[List[float]]:
    """
    Convert various boundary formats to [[lon, lat], ...].
    Handles: GeoJSON Polygon, list of {lat, lon} dicts, list of [lon,lat].
    """
    if isinstance(boundary, dict):
        if boundary.get("type") == "Polygon" and "coordinates" in boundary:
            return boundary["coordinates"][0]
        if boundary.get("type") == "Feature":
            return boundary["geometry"]["coordinates"][0]

    coords = []
    if isinstance(boundary, list):
        for pt in boundary:
            if isinstance(pt, dict):
                lat = pt.get("latitude") or pt.get("lat")
                lon = pt.get("longitude") or pt.get("lng") or pt.get("lon")
                if lat is not None and lon is not None:
                    coords.append([float(lon), float(lat)])
            elif isinstance(pt, (list, tuple)) and len(pt) >= 2:
                coords.append([float(pt[0]), float(pt[1])])
    return coords


# ══════════════════════════════════════════════════════════════════════════
# PUBLIC API
# ══════════════════════════════════════════════════════════════════════════


class GEEClient:
    """
    Google Earth Engine client for Sentinel-2 NDVI analysis.
    """

    @property
    def is_available(self) -> bool:
        """Check if GEE is configured and initialised."""
        return _ensure_ee()

    def compute_ndvi(
        self,
        boundary,
        start_date: str,
        end_date: str,
        farm_id: str = "",
        max_cloud_pct: int = 30,
    ) -> Optional[Dict[str, Any]]:
        """
        Compute NDVI statistics over a farm polygon using GEE Sentinel-2 SR.

        Args:
            boundary: Farm boundary — GeoJSON polygon, list of coords, or list of dicts.
            start_date: ISO date string (YYYY-MM-DD).
            end_date: ISO date string (YYYY-MM-DD).
            farm_id: Identifier for this farm.
            max_cloud_pct: Maximum cloud cover percentage to filter images.

        Returns:
            Dict with NDVI statistics, tile URLs, thumbnail URL, metadata.
            None if GEE is not available or computation fails.
        """
        if not self.is_available:
            return None

        ee = _ee

        try:
            # Parse boundary to [lon, lat] coords
            coords = _boundary_to_coords(boundary)
            if not coords or len(coords) < 3:
                logger.warning("[GEE] Not enough boundary points for polygon.")
                return None

            # Create GEE geometry
            aoi = _make_ee_polygon(coords)

            # Filter Sentinel-2 SR collection
            collection = (
                ee.ImageCollection(S2_COLLECTION)
                .filterBounds(aoi)
                .filterDate(start_date, end_date)
                .filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", max_cloud_pct))
                .map(_mask_s2_clouds)
                .map(_add_ndvi)
            )

            # Check if any images were found
            count = collection.size().getInfo()
            if count == 0:
                logger.warning(f"[GEE] No Sentinel-2 images found for dates {start_date} to {end_date}")
                return None

            logger.info(f"[GEE] Found {count} Sentinel-2 images for farm={farm_id}")

            # Compute median composite NDVI
            ndvi_composite = collection.select("NDVI").median().clip(aoi)

            # Compute statistics
            stats = ndvi_composite.reduceRegion(
                reducer=ee.Reducer.mean()
                    .combine(ee.Reducer.minMax(), sharedInputs=True)
                    .combine(ee.Reducer.stdDev(), sharedInputs=True)
                    .combine(ee.Reducer.median(), sharedInputs=True),
                geometry=aoi,
                scale=10,
                maxPixels=1e9,
                bestEffort=True,
            ).getInfo()

            mean_ndvi = stats.get("NDVI_mean")
            min_ndvi = stats.get("NDVI_min")
            max_ndvi = stats.get("NDVI_max")
            std_ndvi = stats.get("NDVI_stdDev")
            median_ndvi = stats.get("NDVI_median")

            if mean_ndvi is None:
                logger.warning("[GEE] NDVI statistics returned None.")
                return None

            # Generate NDVI visualisation tile URL
            ndvi_vis_params = {
                "min": -0.2,
                "max": 1.0,
                "palette": [
                    "#d73027",  # -0.2 (bare/water)
                    "#f46d43",  # 0.0
                    "#fdae61",  # 0.2
                    "#fee08b",  # 0.3
                    "#d9ef8b",  # 0.4
                    "#a6d96a",  # 0.5
                    "#66bd63",  # 0.6
                    "#1a9850",  # 0.7
                    "#006837",  # 1.0
                ],
            }

            map_id_dict = ndvi_composite.getMapId(ndvi_vis_params)
            tile_url = map_id_dict.get("tile_fetcher").url_format

            # Generate thumbnail
            thumb_params = {
                "region": aoi,
                "dimensions": "512x512",
                "format": "png",
                **ndvi_vis_params,
            }
            thumbnail_url = ndvi_composite.getThumbURL(thumb_params)

            # Get acquisition date info from latest image
            latest_image = collection.sort("system:time_start", False).first()
            acq_timestamp = latest_image.get("system:time_start").getInfo()
            acq_date = datetime.datetime.fromtimestamp(
                acq_timestamp / 1000, tz=datetime.timezone.utc
            ).strftime("%Y-%m-%d")

            # Cloud coverage from the collection
            mean_cloud = collection.aggregate_mean("CLOUDY_PIXEL_PERCENTAGE").getInfo()

            # Compute zone percentages
            healthy_pct, moderate_pct, stress_pct = self._estimate_zones(
                mean_ndvi, min_ndvi, max_ndvi
            )

            # Compute bounding box
            lats = [c[1] for c in coords]
            lons = [c[0] for c in coords]
            bbox = [[min(lats), min(lons)], [max(lats), max(lons)]]

            return {
                "farm_id": farm_id,
                "mean_ndvi": round(mean_ndvi, 6),
                "min_ndvi": round(min_ndvi, 6),
                "max_ndvi": round(max_ndvi, 6),
                "std_ndvi": round(std_ndvi, 6) if std_ndvi else 0.0,
                "median_ndvi": round(median_ndvi, 6) if median_ndvi else mean_ndvi,
                "healthy_percent": round(healthy_pct, 1),
                "moderate_percent": round(moderate_pct, 1),
                "stress_percent": round(stress_pct, 1),
                "acquisition_date": acq_date,
                "cloud_coverage": round(mean_cloud, 2) if mean_cloud else 0.0,
                "image_count": count,
                "satellite": "Sentinel-2 (Google Earth Engine)",
                "data_source": "Google Earth Engine",
                "resolution": "10m",
                "bands": "B08 (NIR) & B04 (Red)",
                "tile_url": tile_url,
                "thumbnail_url": thumbnail_url,
                "bbox": bbox,
                "boundary_coords": coords,
                "zones": [
                    {
                        "label": "Dense Healthy Canopy (NDVI > 0.6)",
                        "percentage": round(healthy_pct, 1),
                        "status": "healthy",
                        "color": "#4CAF50",
                    },
                    {
                        "label": "Moderate Moisture Stress (NDVI 0.3–0.6)",
                        "percentage": round(moderate_pct, 1),
                        "status": "moderate",
                        "color": "#FFA726",
                    },
                    {
                        "label": "Chlorophyll Loss / Severe Stress (NDVI < 0.3)",
                        "percentage": round(stress_pct, 1),
                        "status": "stress",
                        "color": "#EF5350",
                    },
                ],
            }

        except Exception as e:
            logger.error(f"[GEE] NDVI computation failed: {e}", exc_info=True)
            return None

    def get_ndvi_timeseries(
        self,
        boundary,
        start_date: str,
        end_date: str,
        farm_id: str = "",
        max_cloud_pct: int = 30,
    ) -> Optional[List[Dict[str, Any]]]:
        """
        Get NDVI time-series data (one value per Sentinel-2 acquisition).

        Returns a list of {date, mean_ndvi, min_ndvi, max_ndvi} dicts,
        sorted by date ascending.
        """
        if not self.is_available:
            return None

        ee = _ee

        try:
            coords = _boundary_to_coords(boundary)
            if not coords or len(coords) < 3:
                return None

            aoi = _make_ee_polygon(coords)

            collection = (
                ee.ImageCollection(S2_COLLECTION)
                .filterBounds(aoi)
                .filterDate(start_date, end_date)
                .filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", max_cloud_pct))
                .map(_mask_s2_clouds)
                .map(_add_ndvi)
                .select("NDVI")
            )

            count = collection.size().getInfo()
            if count == 0:
                return None

            # For each image, compute mean/min/max NDVI over the AOI
            def _extract_stats(image):
                stats = image.reduceRegion(
                    reducer=ee.Reducer.mean()
                        .combine(ee.Reducer.minMax(), sharedInputs=True),
                    geometry=aoi,
                    scale=10,
                    maxPixels=1e8,
                    bestEffort=True,
                )
                return image.set({
                    "ndvi_mean": stats.get("NDVI_mean"),
                    "ndvi_min": stats.get("NDVI_min"),
                    "ndvi_max": stats.get("NDVI_max"),
                    "date": image.date().format("YYYY-MM-dd"),
                })

            stats_collection = collection.map(_extract_stats)

            # Fetch results
            features = stats_collection.getInfo()["features"] if hasattr(stats_collection, "getInfo") else []

            # Extract from feature properties
            result_list = stats_collection.aggregate_array("date").getInfo()
            means = stats_collection.aggregate_array("ndvi_mean").getInfo()
            mins = stats_collection.aggregate_array("ndvi_min").getInfo()
            maxs = stats_collection.aggregate_array("ndvi_max").getInfo()

            timeseries = []
            for i in range(len(result_list)):
                if means[i] is not None:
                    timeseries.append({
                        "date": result_list[i],
                        "mean_ndvi": round(means[i], 4),
                        "min_ndvi": round(mins[i], 4) if mins[i] is not None else None,
                        "max_ndvi": round(maxs[i], 4) if maxs[i] is not None else None,
                    })

            # Sort by date
            timeseries.sort(key=lambda x: x["date"])

            # Deduplicate by date (keep mean of same-day observations)
            deduped = {}
            for entry in timeseries:
                d = entry["date"]
                if d not in deduped:
                    deduped[d] = entry
                else:
                    # Average with existing
                    existing = deduped[d]
                    existing["mean_ndvi"] = round(
                        (existing["mean_ndvi"] + entry["mean_ndvi"]) / 2, 4
                    )

            logger.info(f"[GEE] Time-series: {len(deduped)} data points for farm={farm_id}")
            return list(deduped.values())

        except Exception as e:
            logger.error(f"[GEE] Time-series failed: {e}", exc_info=True)
            return None

    @staticmethod
    def _estimate_zones(mean_ndvi: float, min_ndvi: float, max_ndvi: float) -> tuple:
        """Estimate zone percentages from NDVI statistics."""
        ndvi_range = max_ndvi - min_ndvi if max_ndvi > min_ndvi else 0.5

        if mean_ndvi >= 0.65:
            healthy_pct = min(85, 60 + (mean_ndvi - 0.5) * 80)
            stress_pct = max(2, (0.3 - min_ndvi) / ndvi_range * 15)
        elif mean_ndvi >= 0.45:
            healthy_pct = min(60, 30 + (mean_ndvi - 0.3) * 60)
            stress_pct = max(5, (0.3 - min_ndvi) / ndvi_range * 25)
        else:
            healthy_pct = max(5, mean_ndvi * 30)
            stress_pct = min(60, 30 + (0.45 - mean_ndvi) * 80)

        moderate_pct = 100 - healthy_pct - stress_pct
        if moderate_pct < 0:
            moderate_pct = 0.0
            healthy_pct = 100 - stress_pct

        return healthy_pct, moderate_pct, stress_pct


# ── Singleton ───────────────────────────────────────────────────────────

gee_client = GEEClient()
