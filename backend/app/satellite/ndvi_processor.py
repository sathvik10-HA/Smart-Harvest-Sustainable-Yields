import datetime
import asyncio
from typing import Optional
from app.satellite.agromonitoring_client import agro_client
from app.satellite.gee_client import gee_client
from app.satellite.ndvi import classify_vegetation_status
from app.core.logging import logger


class NdviProcessor:
    """
    Satellite Multi-Spectral Crop Telemetry Module.
    Fetches real NDVI data from Google Earth Engine (primary),
    Agromonitoring (secondary), or simulated values (fallback).
    """

    def process_field_boundary(self, boundary_points: list, farm_id: str) -> dict:
        """
        Computes NDVI statistics and zone breakdown based on field boundary coordinates.
        Tries GEE first, then Agromonitoring, then simulation fallback.
        """
        # ── Try Google Earth Engine (primary) ──
        try:
            gee_result = self._fetch_gee_ndvi(boundary_points, farm_id)
            if gee_result:
                logger.info(f"[NdviProcessor] Using Google Earth Engine for farm={farm_id}")
                return gee_result
        except Exception as e:
            logger.warning(f"[NdviProcessor] GEE NDVI fetch failed: {e}")

        # ── Try Agromonitoring (secondary) ──
        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor() as pool:
                    result = pool.submit(
                        asyncio.run, self._fetch_real_ndvi(boundary_points, farm_id)
                    ).result(timeout=20)
            else:
                result = loop.run_until_complete(
                    self._fetch_real_ndvi(boundary_points, farm_id)
                )
            if result:
                return result
        except Exception as e:
            logger.warning(f"[NdviProcessor] Real NDVI fetch failed: {e}. Using fallback.")

        return self._fallback_ndvi(farm_id)

    def _fetch_gee_ndvi(self, boundary_points: list, farm_id: str) -> Optional[dict]:
        """Fetch NDVI data from Google Earth Engine Sentinel-2 SR."""
        if not gee_client.is_available:
            return None

        # Use last 90 days
        end_date = datetime.date.today().isoformat()
        start_date = (datetime.date.today() - datetime.timedelta(days=90)).isoformat()

        gee_data = gee_client.compute_ndvi(
            boundary=boundary_points,
            start_date=start_date,
            end_date=end_date,
            farm_id=farm_id,
        )

        if not gee_data or gee_data.get("mean_ndvi") is None:
            return None

        mean_ndvi = gee_data["mean_ndvi"]
        status = classify_vegetation_status(mean_ndvi)

        return {
            "farm_id": farm_id,
            "satellite": gee_data["satellite"],
            "acquisition_date": gee_data["acquisition_date"],
            "stats": {
                "mean_ndvi": round(mean_ndvi, 4),
                "min_ndvi": round(gee_data["min_ndvi"], 4),
                "max_ndvi": round(gee_data["max_ndvi"], 4),
                "std_ndvi": round(gee_data.get("std_ndvi", 0), 4),
                "median_ndvi": round(gee_data.get("median_ndvi", mean_ndvi), 4),
                "healthy_percent": gee_data["healthy_percent"],
                "moderate_percent": gee_data["moderate_percent"],
                "stress_percent": gee_data["stress_percent"],
            },
            "zones": gee_data["zones"],
            "data_source": "Google Earth Engine",
            "cloud_coverage": gee_data.get("cloud_coverage", 0.0),
            "image_count": gee_data.get("image_count", 0),
            "resolution": "10m",
            "tile_urls": {"ndvi": gee_data.get("tile_url", "")},
            "image_urls": {"ndvi": gee_data.get("thumbnail_url", "")},
            "analyzed_at": datetime.datetime.now(datetime.timezone.utc),
        }

    async def _fetch_real_ndvi(self, boundary_points: list, farm_id: str) -> Optional[dict]:
        """Fetch real NDVI data from Agromonitoring API."""
        if not agro_client.is_configured:
            return None

        # Convert boundary points to [lon, lat] pairs for GeoJSON
        coords = self._to_geojson_coords(boundary_points)
        if not coords or len(coords) < 3:
            logger.warning("[NdviProcessor] Not enough boundary points for polygon.")
            return None

        # Ensure polygon is closed
        if coords[0] != coords[-1]:
            coords.append(coords[0])

        # Register polygon and get NDVI stats
        polygon_id = await agro_client.get_or_create_polygon(farm_id, coords, farm_id)
        if not polygon_id:
            return None

        stats = await agro_client.get_ndvi_stats(polygon_id)
        if not stats or "mean_ndvi" not in stats:
            return None

        mean_ndvi = stats["mean_ndvi"]
        min_ndvi = stats["min_ndvi"]
        max_ndvi = stats["max_ndvi"]

        # Classify zones based on NDVI range
        healthy_pct, moderate_pct, stress_pct = self._estimate_zone_pcts(mean_ndvi, min_ndvi, max_ndvi)

        return {
            "farm_id": farm_id,
            "satellite": stats.get("satellite", "Sentinel-2"),
            "acquisition_date": stats.get("acquisition_date", datetime.date.today().isoformat()),
            "stats": {
                "mean_ndvi": round(mean_ndvi, 4),
                "min_ndvi": round(min_ndvi, 4),
                "max_ndvi": round(max_ndvi, 4),
                "healthy_percent": healthy_pct,
                "moderate_percent": moderate_pct,
                "stress_percent": stress_pct
            },
            "zones": [
                {
                    "label": "Dense Healthy Canopy (NDVI > 0.6)",
                    "percentage": healthy_pct,
                    "status": "healthy",
                    "color": "#4CAF50"
                },
                {
                    "label": "Moderate Moisture Stress (NDVI 0.3 - 0.6)",
                    "percentage": moderate_pct,
                    "status": "moderate",
                    "color": "#FFA726"
                },
                {
                    "label": "Chlorophyll Loss / Severe Stress (NDVI < 0.3)",
                    "percentage": stress_pct,
                    "status": "stress",
                    "color": "#EF5350"
                }
            ],
            "data_source": stats.get("data_source", "Agromonitoring API"),
            "cloud_coverage": stats.get("cloud_coverage", 0.0),
            "resolution": "10m",
            "tile_urls": stats.get("tile_urls", {}),
            "image_urls": stats.get("image_urls", {}),
            "analyzed_at": datetime.datetime.now(datetime.timezone.utc)
        }

    def _fallback_ndvi(self, farm_id: str) -> dict:
        """Fallback simulated NDVI data when API is unavailable."""
        mean_ndvi = 0.74
        min_ndvi = 0.22
        max_ndvi = 0.91
        healthy_pct = 74.5
        moderate_pct = 19.0
        stress_pct = 6.5

        return {
            "farm_id": farm_id,
            "satellite": "Sentinel-2 Multi-Spectral Scanner",
            "acquisition_date": datetime.date.today().isoformat(),
            "stats": {
                "mean_ndvi": mean_ndvi,
                "min_ndvi": min_ndvi,
                "max_ndvi": max_ndvi,
                "healthy_percent": healthy_pct,
                "moderate_percent": moderate_pct,
                "stress_percent": stress_pct
            },
            "zones": [
                {
                    "label": "Dense Healthy Canopy (NDVI > 0.6)",
                    "percentage": healthy_pct,
                    "status": "healthy",
                    "color": "#4CAF50"
                },
                {
                    "label": "Moderate Moisture Stress (NDVI 0.3 - 0.6)",
                    "percentage": moderate_pct,
                    "status": "moderate",
                    "color": "#FFA726"
                },
                {
                    "label": "Chlorophyll Loss / Severe Stress (NDVI < 0.3)",
                    "percentage": stress_pct,
                    "status": "stress",
                    "color": "#EF5350"
                }
            ],
            "data_source": "Simulated (API unavailable)",
            "resolution": "10m",
            "analyzed_at": datetime.datetime.now(datetime.timezone.utc)
        }

    def _to_geojson_coords(self, boundary_points: list) -> list:
        """Convert boundary points (various formats) to [lon, lat] pairs."""
        coords = []
        for pt in boundary_points:
            if isinstance(pt, dict):
                lat = pt.get("latitude") or pt.get("lat")
                lon = pt.get("longitude") or pt.get("lng") or pt.get("lon")
                if lat is not None and lon is not None:
                    coords.append([float(lon), float(lat)])
            elif isinstance(pt, (list, tuple)) and len(pt) >= 2:
                # Assume [lon, lat] or [lat, lon] — GeoJSON standard is [lon, lat]
                coords.append([float(pt[0]), float(pt[1])])
        return coords

    def _estimate_zone_pcts(self, mean_ndvi: float, min_ndvi: float, max_ndvi: float) -> tuple:
        """Estimate zone percentages from NDVI statistics."""
        ndvi_range = max_ndvi - min_ndvi if max_ndvi > min_ndvi else 0.5

        if mean_ndvi >= 0.65:
            healthy_pct = round(min(85, 60 + (mean_ndvi - 0.5) * 80), 1)
            stress_pct = round(max(2, (0.3 - min_ndvi) / ndvi_range * 15), 1)
        elif mean_ndvi >= 0.45:
            healthy_pct = round(min(60, 30 + (mean_ndvi - 0.3) * 60), 1)
            stress_pct = round(max(5, (0.3 - min_ndvi) / ndvi_range * 25), 1)
        else:
            healthy_pct = round(max(5, mean_ndvi * 30), 1)
            stress_pct = round(min(60, 30 + (0.45 - mean_ndvi) * 80), 1)

        moderate_pct = round(100 - healthy_pct - stress_pct, 1)
        if moderate_pct < 0:
            moderate_pct = 0.0
            healthy_pct = round(100 - stress_pct, 1)

        return healthy_pct, moderate_pct, stress_pct


ndvi_processor = NdviProcessor()