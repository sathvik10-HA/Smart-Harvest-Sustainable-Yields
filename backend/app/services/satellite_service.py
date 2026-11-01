from typing import Dict, Any, List
from app.services.farm_service import farm_service
from app.satellite.satellite_processor import satellite_processor
from app.database.repositories.analysis_repository import analysis_repo
from app.core.logging import logger

class SatelliteService:
    async def analyze_farm_ndvi(self, user_id: str, farm_id: str, start_date: str, end_date: str) -> Dict[str, Any]:
        farm = await farm_service.get_farm_by_id(user_id, farm_id)
        boundary = farm.get("boundary")
        coords = boundary.get("coordinates") if isinstance(boundary, dict) else None

        if not coords or len(coords) == 0 or len(coords[0]) < 3:
            lat = farm.get("latitude", 12.9716)
            lon = farm.get("longitude", 77.5946)
            boundary = {
                "type": "Polygon",
                "coordinates": [[[lon-0.01, lat-0.01], [lon+0.01, lat-0.01], [lon+0.01, lat+0.01], [lon-0.01, lat+0.01], [lon-0.01, lat-0.01]]]
            }

        result = satellite_processor.process_farm_ndvi(farm_id, boundary, start_date, end_date)

        # Ensure boundary is always in the response for the frontend map
        if "boundary" not in result or not result["boundary"]:
            result["boundary"] = boundary

        # Attach farm metadata for frontend context
        result["farmName"] = farm.get("farmName") or farm.get("name", f"Field #{farm_id}")
        result["cropType"] = farm.get("cropType") or farm.get("crop_type", "Crop")

        await analysis_repo.save_satellite_analysis(user_id, farm_id, result)
        return result

    async def get_ndvi_history(self, user_id: str, farm_id: str) -> List[Dict[str, Any]]:
        await farm_service.get_farm_by_id(user_id, farm_id)
        history = await analysis_repo.get_farm_satellite_history(farm_id)

        # If no history, return multiple simulated chronological frames for time-lapse
        if not history:
            farm = await farm_service.get_farm_by_id(user_id, farm_id)
            boundary = farm.get("boundary")
            if not boundary or boundary.get("type") != "Polygon" or not boundary.get("coordinates"):
                lat = float(farm.get("latitude") or 12.5218)
                lon = float(farm.get("longitude") or 76.8951)
                delta = 0.003
                boundary = {
                    "type": "Polygon",
                    "coordinates": [[[lon - delta, lat - delta], [lon + delta, lat - delta], [lon + delta, lat + delta], [lon - delta, lat + delta], [lon - delta, lat - delta]]]
                }
            demo_dates = [
                ("2026-05-10", "2026-05-25"),
                ("2026-06-10", "2026-06-25"),
                ("2026-07-10", "2026-07-25"),
                ("2026-08-10", "2026-08-25"),
                ("2026-09-10", "2026-09-25"),
                ("2026-10-10", "2026-10-24"),
            ]
            frames = []
            for s_date, e_date in demo_dates:
                demo = satellite_processor._simulate_ndvi(farm_id, boundary, s_date, e_date)
                demo["farmName"] = farm.get("farmName") or farm.get("name", "")
                demo["cropType"] = farm.get("cropType") or farm.get("crop_type", "")
                demo["date"] = e_date
                demo["createdAt"] = f"{e_date}T00:00:00Z"
                frames.append(demo)
            return frames

        return history


satellite_service = SatelliteService()
