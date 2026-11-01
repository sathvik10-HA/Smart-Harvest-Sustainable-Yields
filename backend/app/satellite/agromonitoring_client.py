"""
Agromonitoring (OpenWeatherMap Agro) API Client.

Provides real satellite NDVI data by:
  1. Registering farm polygons with the Agromonitoring service
  2. Querying satellite imagery (Sentinel-2 / Landsat 8) for NDVI statistics

API docs: https://agromonitoring.com/api
"""

import httpx
import time
import datetime
from typing import Dict, Any, Optional, List
from app.core.config import settings
from app.core.logging import logger

AGRO_BASE_URL = "https://api.agromonitoring.com/agro/1.0"


class AgromonitoringClient:
    def __init__(self):
        self.api_key = settings.AGROMONITORING_API_KEY
        # Local cache: farm_id -> polygon_id (avoids re-creating polygons)
        self._polygon_cache: Dict[str, str] = {}

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key and self.api_key.strip())

    # ── Polygon Management ──────────────────────────────────────────────

    async def _list_polygons(self) -> List[Dict[str, Any]]:
        """List all registered polygons for this API key."""
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"{AGRO_BASE_URL}/polygons",
                    params={"appid": self.api_key}
                )
                if resp.status_code == 200:
                    return resp.json()
        except Exception as e:
            logger.warning(f"[Agro] Failed to list polygons: {e}")
        return []

    async def get_or_create_polygon(
        self, farm_id: str, boundary_coords: List[List[float]], farm_name: str = ""
    ) -> Optional[str]:
        """
        Get existing polygon ID for a farm, or create a new one.
        boundary_coords: list of [lon, lat] pairs forming a closed polygon ring.
        Returns the Agromonitoring polygon ID or None on failure.
        """
        # Check local cache first
        if farm_id in self._polygon_cache:
            return self._polygon_cache[farm_id]

        if not self.is_configured:
            return None

        # Check if polygon already exists on Agromonitoring (by name match)
        existing = await self._list_polygons()
        for poly in existing:
            if poly.get("name", "") == f"sh_{farm_id}":
                poly_id = poly["id"]
                self._polygon_cache[farm_id] = poly_id
                logger.info(f"[Agro] Found existing polygon for farm {farm_id}: {poly_id}")
                return poly_id

        # Create new polygon
        geo_json = {
            "type": "Feature",
            "properties": {"name": farm_name or farm_id},
            "geometry": {
                "type": "Polygon",
                "coordinates": [boundary_coords]
            }
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(
                    f"{AGRO_BASE_URL}/polygons",
                    params={"appid": self.api_key},
                    json={"name": f"sh_{farm_id}", "geo_json": geo_json}
                )
                if resp.status_code in (200, 201):
                    data = resp.json()
                    poly_id = data["id"]
                    self._polygon_cache[farm_id] = poly_id
                    logger.info(f"[Agro] Created polygon for farm {farm_id}: {poly_id}")
                    return poly_id
                else:
                    logger.error(f"[Agro] Polygon creation failed ({resp.status_code}): {resp.text}")
        except Exception as e:
            logger.error(f"[Agro] Polygon creation error: {e}")

        return None

    # ── Satellite Imagery ───────────────────────────────────────────────

    async def get_satellite_images(
        self, polygon_id: str, start_date: str = "", end_date: str = ""
    ) -> List[Dict[str, Any]]:
        """
        Fetch available satellite images for a polygon within a date range.
        Returns list of image metadata sorted by acquisition date (newest first).
        """
        if not self.is_configured or not polygon_id:
            return []

        now_ts = int(time.time())

        # Parse end date, but clamp to current time to avoid "end after now" API error
        if end_date:
            try:
                end_ts = int(datetime.datetime.strptime(end_date, "%Y-%m-%d").timestamp())
            except ValueError:
                end_ts = now_ts
            end_ts = min(end_ts, now_ts)
        else:
            end_ts = now_ts

        # Parse start date, default to 90 days back for better image availability
        if start_date:
            try:
                start_ts = int(datetime.datetime.strptime(start_date, "%Y-%m-%d").timestamp())
            except ValueError:
                start_ts = end_ts - (90 * 24 * 3600)
        else:
            start_ts = end_ts - (90 * 24 * 3600)

        # Ensure start < end
        if start_ts >= end_ts:
            start_ts = end_ts - (90 * 24 * 3600)

        return await self._search_images(polygon_id, start_ts, end_ts)

    async def _search_images(self, polygon_id: str, start_ts: int, end_ts: int) -> List[Dict[str, Any]]:
        """Internal: call the image/search endpoint. Handles server clock skew gracefully."""
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"{AGRO_BASE_URL}/image/search",
                    params={
                        "polyid": polygon_id,
                        "start": start_ts,
                        "end": end_ts,
                        "appid": self.api_key
                    }
                )
                if resp.status_code == 200:
                    images = resp.json()
                    images.sort(key=lambda x: x.get("dt", 0), reverse=True)
                    return images

                # Handle clock skew: if server says "end after now", use server's Date header
                if resp.status_code == 400 and "after now" in resp.text:
                    server_date = resp.headers.get("Date", "")
                    server_now = self._parse_server_date(server_date)
                    if server_now:
                        logger.info(f"[Agro] Clock skew detected. Server time: {server_now}. Retrying with server time.")
                        server_end = int(server_now.timestamp())
                        server_start = server_end - (90 * 24 * 3600)
                        resp2 = await client.get(
                            f"{AGRO_BASE_URL}/image/search",
                            params={
                                "polyid": polygon_id,
                                "start": server_start,
                                "end": server_end,
                                "appid": self.api_key
                            }
                        )
                        if resp2.status_code == 200:
                            images = resp2.json()
                            images.sort(key=lambda x: x.get("dt", 0), reverse=True)
                            return images
                        else:
                            logger.warning(f"[Agro] Retry also failed ({resp2.status_code}): {resp2.text}")
                    else:
                        logger.warning(f"[Agro] Could not parse server Date header for clock skew recovery.")

                logger.warning(f"[Agro] Image search failed ({resp.status_code}): {resp.text}")
        except Exception as e:
            logger.error(f"[Agro] Image search error: {e}")

        return []

    @staticmethod
    def _parse_server_date(date_str: str) -> Optional[datetime.datetime]:
        """Parse HTTP Date header (e.g. 'Wed, 26 Aug 2026 07:46:24 GMT')."""
        if not date_str:
            return None
        try:
            from email.utils import parsedate_to_datetime
            return parsedate_to_datetime(date_str)
        except Exception:
            return None

    async def get_ndvi_stats(
        self, polygon_id: str, start_date: str = "", end_date: str = ""
    ) -> Optional[Dict[str, Any]]:
        """
        Get the latest NDVI statistics for a polygon.
        Returns dict with mean/min/max NDVI, cloud coverage, acquisition date, etc.
        """
        images = await self.get_satellite_images(polygon_id, start_date, end_date)

        if not images:
            return None

        # Find the most recent image with acceptable cloud cover (< 50%)
        best_image = None
        for img in images:
            cloud = img.get("cl", 100)
            if cloud < 50:
                best_image = img
                break

        if not best_image:
            # Fall back to most recent regardless of cloud cover
            best_image = images[0]

        # Fetch NDVI stats tile for this image
        stats_url = best_image.get("stats", {}).get("ndvi", "")
        ndvi_data = None

        if stats_url:
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    resp = await client.get(stats_url)
                    if resp.status_code == 200:
                        ndvi_data = resp.json()
            except Exception as e:
                logger.warning(f"[Agro] NDVI stats fetch error: {e}")

        acq_date = datetime.datetime.utcfromtimestamp(
            best_image.get("dt", int(time.time()))
        ).strftime("%Y-%m-%d")

        result = {
            "acquisition_date": acq_date,
            "satellite": best_image.get("type", "Sentinel-2"),
            "cloud_coverage": round(best_image.get("cl", 0) / 100, 2),
            "data_source": f"{best_image.get('type', 'Sentinel-2')} via Agromonitoring",
        }

        if ndvi_data:
            result.update({
                "mean_ndvi": round(ndvi_data.get("mean", 0.0), 4),
                "min_ndvi": round(ndvi_data.get("min", 0.0), 4),
                "max_ndvi": round(ndvi_data.get("max", 0.0), 4),
                "median_ndvi": round(ndvi_data.get("median", 0.0), 4),
                "std_ndvi": round(ndvi_data.get("std", 0.0), 4),
                "p25_ndvi": round(ndvi_data.get("p25", 0.0), 4),
                "p75_ndvi": round(ndvi_data.get("p75", 0.0), 4),
                "num_pixels": ndvi_data.get("num", 0),
            })

        # Also attach tile URLs for frontend map overlay
        tile_urls = {}
        for layer in ("ndvi", "evi", "truecolor", "falsecolor"):
            tile_url = best_image.get("tile", {}).get(layer, "")
            if tile_url:
                tile_urls[layer] = tile_url
        if tile_urls:
            result["tile_urls"] = tile_urls

        # Attach image URLs
        image_urls = {}
        for layer in ("ndvi", "evi", "truecolor", "falsecolor"):
            img_url = best_image.get("image", {}).get(layer, "")
            if img_url:
                image_urls[layer] = img_url
        if image_urls:
            result["image_urls"] = image_urls

        return result


agro_client = AgromonitoringClient()
