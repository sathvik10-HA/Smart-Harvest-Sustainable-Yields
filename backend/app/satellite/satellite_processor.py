import uuid
import datetime
import asyncio
import numpy as np
from typing import Dict, Any, Optional
from app.satellite.geometry import extract_polygon_coordinates
from app.satellite.ndvi import compute_ndvi_from_bands, classify_vegetation_status
from app.satellite.agromonitoring_client import agro_client
from app.satellite.gee_client import gee_client
from app.core.config import settings
from app.core.logging import logger


class SatelliteProcessor:
    def process_farm_ndvi(self, farm_id: str, boundary: Dict[str, Any], start_date: str, end_date: str) -> Dict[str, Any]:
        """
        Processes satellite imagery over farm boundary.
        Priority: Google Earth Engine → Agromonitoring → Simulation.
        """
        # ── Try Google Earth Engine (primary) ──
        try:
            gee_result = self._fetch_gee_data(farm_id, boundary, start_date, end_date)
            if gee_result:
                logger.info(f"[SatelliteProcessor] Using Google Earth Engine for farm={farm_id}")
                return gee_result
        except Exception as e:
            logger.warning(f"[SatelliteProcessor] GEE fetch failed: {e}")

        # ── Try Agromonitoring (secondary) ──
        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor() as pool:
                    result = pool.submit(
                        asyncio.run, self._fetch_real_data(farm_id, boundary, start_date, end_date)
                    ).result(timeout=20)
            else:
                result = loop.run_until_complete(
                    self._fetch_real_data(farm_id, boundary, start_date, end_date)
                )
            if result:
                return result
        except Exception as e:
            logger.warning(f"[SatelliteProcessor] Real data fetch failed: {e}. Using simulation.")

        return self._simulate_ndvi(farm_id, boundary, start_date, end_date)

    def _fetch_gee_data(self, farm_id: str, boundary: Dict[str, Any], start_date: str, end_date: str) -> Optional[Dict[str, Any]]:
        """Fetch NDVI data from Google Earth Engine Sentinel-2 SR."""
        if not gee_client.is_available:
            return None

        gee_data = gee_client.compute_ndvi(
            boundary=boundary,
            start_date=start_date,
            end_date=end_date,
            farm_id=farm_id,
        )

        if not gee_data or gee_data.get("mean_ndvi") is None:
            return None

        mean_ndvi = gee_data["mean_ndvi"]
        min_ndvi = gee_data["min_ndvi"]
        max_ndvi = gee_data["max_ndvi"]
        status = classify_vegetation_status(mean_ndvi)

        healthy_pct = gee_data["healthy_percent"]
        moderate_pct = gee_data["moderate_percent"]
        stress_pct = gee_data["stress_percent"]

        analysis_id = f"ndvi_{uuid.uuid4().hex[:10]}"
        obs_date = gee_data.get("acquisition_date", end_date or datetime.date.today().strftime("%Y-%m-%d"))

        # Compute bounding box from coordinates
        coords = gee_data.get("boundary_coords", [])
        bbox = gee_data.get("bbox", [[12.5200, 76.8900], [12.5250, 76.9000]])

        return {
            "analysisId": analysis_id,
            "farmId": farm_id,
            "meanNDVI": round(mean_ndvi, 4),
            "minNDVI": round(min_ndvi, 4),
            "maxNDVI": round(max_ndvi, 4),
            "stdNDVI": round(gee_data.get("std_ndvi", 0), 4),
            "medianNDVI": round(gee_data.get("median_ndvi", mean_ndvi), 4),
            "healthyPercent": round(healthy_pct, 1),
            "moderatePercent": round(moderate_pct, 1),
            "stressPercent": round(stress_pct, 1),
            "observationDate": obs_date,
            "status": status,
            "cloudCoverage": gee_data.get("cloud_coverage", 0.0),
            "imageCount": gee_data.get("image_count", 0),
            "satellite": gee_data["satellite"],
            "dataSource": "Google Earth Engine",
            "resolution": "10m",
            "bands": "B08 (NIR) & B04 (Red)",
            "tileUrls": {"ndvi": gee_data.get("tile_url", "")},
            "imageUrls": {"ndvi": gee_data.get("thumbnail_url", "")},
            "boundary": boundary,
            "bbox": bbox,
            "zones": gee_data["zones"],
            "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        }

    async def _fetch_real_data(self, farm_id: str, boundary: Dict[str, Any], start_date: str, end_date: str) -> Optional[Dict[str, Any]]:
        """Fetch real satellite NDVI from Agromonitoring."""
        if not agro_client.is_configured:
            return None

        coords = extract_polygon_coordinates(boundary)
        if not coords or len(coords) < 3:
            return None

        # Convert to [lon, lat] format if needed
        geo_coords = []
        for pt in coords:
            if isinstance(pt, dict):
                lat = pt.get("latitude") or pt.get("lat") or pt.get(1)
                lon = pt.get("longitude") or pt.get("lng") or pt.get("lon") or pt.get(0)
                geo_coords.append([float(lon), float(lat)])
            elif isinstance(pt, (list, tuple)) and len(pt) >= 2:
                geo_coords.append([float(pt[0]), float(pt[1])])

        if len(geo_coords) < 3:
            return None

        # Ensure closed ring
        if geo_coords[0] != geo_coords[-1]:
            geo_coords.append(geo_coords[0])

        polygon_id = await agro_client.get_or_create_polygon(farm_id, geo_coords, farm_id)
        if not polygon_id:
            return None

        stats = await agro_client.get_ndvi_stats(polygon_id, start_date, end_date)
        if not stats or "mean_ndvi" not in stats:
            return None

        mean_ndvi = stats["mean_ndvi"]
        min_ndvi = stats["min_ndvi"]
        max_ndvi = stats["max_ndvi"]
        status = classify_vegetation_status(mean_ndvi)

        # Estimate zone percentages
        healthy_pct, moderate_pct, stress_pct = self._estimate_zone_pcts(mean_ndvi, min_ndvi, max_ndvi)

        analysis_id = f"ndvi_{uuid.uuid4().hex[:10]}"
        obs_date = stats.get("acquisition_date", end_date or datetime.date.today().strftime("%Y-%m-%d"))

        # Compute bounding box from coordinates for frontend map fitting
        lats = [c[1] for c in geo_coords]
        lons = [c[0] for c in geo_coords]
        bbox = [[min(lats), min(lons)], [max(lats), max(lons)]]

        return {
            "analysisId": analysis_id,
            "farmId": farm_id,
            "meanNDVI": round(mean_ndvi, 4),
            "minNDVI": round(min_ndvi, 4),
            "maxNDVI": round(max_ndvi, 4),
            "healthyPercent": round(healthy_pct, 1),
            "moderatePercent": round(moderate_pct, 1),
            "stressPercent": round(stress_pct, 1),
            "observationDate": obs_date,
            "status": status,
            "cloudCoverage": stats.get("cloud_coverage", 0.0),
            "satellite": stats.get("satellite", "Sentinel-2"),
            "dataSource": stats.get("data_source", "Agromonitoring API"),
            "resolution": "10m",
            "bands": "B08 (NIR) & B04 (Red)",
            "tileUrls": stats.get("tile_urls", {}),
            "imageUrls": stats.get("image_urls", {}),
            "boundary": boundary,
            "bbox": bbox,
            "zones": [
                {"label": "Dense Healthy Canopy (NDVI > 0.6)", "percentage": healthy_pct, "status": "healthy", "color": "#4CAF50"},
                {"label": "Moderate Moisture Stress (NDVI 0.3–0.6)", "percentage": moderate_pct, "status": "moderate", "color": "#FFA726"},
                {"label": "Chlorophyll Loss / Severe Stress (NDVI < 0.3)", "percentage": stress_pct, "status": "stress", "color": "#EF5350"}
            ],
            "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat()
        }

    def _simulate_ndvi(self, farm_id: str, boundary: Dict[str, Any], start_date: str, end_date: str) -> Dict[str, Any]:
        """Fallback: Generate simulated NDVI data with full response shape."""
        coords = extract_polygon_coordinates(boundary)

        np.random.seed(abs(hash(farm_id + start_date)) % 2**32)
        nir_grid = np.random.uniform(0.35, 0.60, (50, 50))
        red_grid = np.random.uniform(0.08, 0.20, (50, 50))

        ndvi_grid = compute_ndvi_from_bands(nir_grid, red_grid)

        mean_ndvi = float(np.mean(ndvi_grid))
        min_ndvi = float(np.min(ndvi_grid))
        max_ndvi = float(np.max(ndvi_grid))
        status = classify_vegetation_status(mean_ndvi)

        healthy_pct, moderate_pct, stress_pct = self._estimate_zone_pcts(mean_ndvi, min_ndvi, max_ndvi)

        analysis_id = f"ndvi_{uuid.uuid4().hex[:10]}"
        obs_date = end_date if end_date else datetime.date.today().strftime("%Y-%m-%d")

        # Compute bbox from boundary
        bbox = [[12.5200, 76.8900], [12.5250, 76.9000]]  # default
        if coords and len(coords) >= 3:
            lats = []
            lons = []
            for pt in coords:
                if isinstance(pt, (list, tuple)) and len(pt) >= 2:
                    lons.append(float(pt[0]))
                    lats.append(float(pt[1]))
            if lats and lons:
                bbox = [[min(lats), min(lons)], [max(lats), max(lons)]]

        return {
            "analysisId": analysis_id,
            "farmId": farm_id,
            "meanNDVI": round(mean_ndvi, 4),
            "minNDVI": round(min_ndvi, 4),
            "maxNDVI": round(max_ndvi, 4),
            "healthyPercent": round(healthy_pct, 1),
            "moderatePercent": round(moderate_pct, 1),
            "stressPercent": round(stress_pct, 1),
            "observationDate": obs_date,
            "status": status,
            "cloudCoverage": 0.04,
            "satellite": "Sentinel-2 (Simulated)",
            "dataSource": "Simulated (API unavailable)",
            "resolution": "10m",
            "bands": "B08 (NIR) & B04 (Red)",
            "tileUrls": {},
            "imageUrls": {},
            "boundary": boundary,
            "bbox": bbox,
            "zones": [
                {"label": "Dense Healthy Canopy (NDVI > 0.6)", "percentage": healthy_pct, "status": "healthy", "color": "#4CAF50"},
                {"label": "Moderate Moisture Stress (NDVI 0.3–0.6)", "percentage": moderate_pct, "status": "moderate", "color": "#FFA726"},
                {"label": "Chlorophyll Loss / Severe Stress (NDVI < 0.3)", "percentage": stress_pct, "status": "stress", "color": "#EF5350"}
            ],
            "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat()
        }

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


satellite_processor = SatelliteProcessor()
