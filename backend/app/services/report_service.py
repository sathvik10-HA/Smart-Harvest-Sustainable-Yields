import uuid
import datetime
from typing import Dict, Any
from app.services.farm_service import farm_service
from app.services.crop_service import crop_service
from app.services.weather_service import weather_service
from app.database.repositories.analysis_repository import analysis_repo

class ReportService:
    async def generate_farm_report(self, user_id: str, farm_id: str) -> Dict[str, Any]:
        farm = await farm_service.get_farm_by_id(user_id, farm_id)
        crops = await crop_service.get_crops_by_farm(user_id, farm_id)
        
        lat = farm.get("latitude", 12.97)
        lon = farm.get("longitude", 77.59)
        weather = await weather_service.get_current_weather(lat, lon)

        disease_history = await analysis_repo.get_user_disease_history(user_id, farm_id)
        satellite_history = await analysis_repo.get_farm_satellite_history(farm_id)
        rec_history = await analysis_repo.get_farm_recommendations(farm_id)

        latest_ndvi = satellite_history[-1] if satellite_history else None
        latest_rec = rec_history[-1] if rec_history else None

        observations = []
        if latest_ndvi:
            observations.append(f"Vegetation status is {latest_ndvi.get('status')} with Mean NDVI of {latest_ndvi.get('meanNDVI')}.")
        if disease_history:
            last_dis = disease_history[-1]
            observations.append(f"Latest leaf scan recorded {last_dis.get('prediction')} ({last_dis.get('severity')} severity).")
        if weather and weather.get("alerts"):
            observations.append(f"Active weather alert: {weather['alerts'][0]['message']}")
        if not observations:
            observations.append("Farm operational. Routine crop monitoring active.")

        report_id = f"report_{uuid.uuid4().hex[:10]}"
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()

        return {
            "reportId": report_id,
            "farmId": farm_id,
            "farmName": farm.get("farmName", "Farm"),
            "location": farm.get("location", ""),
            "area": farm.get("area", 1.0),
            "cropType": farm.get("cropType", "Tomato"),
            "generatedAt": now,
            "farmDetails": farm,
            "cropDetails": crops,
            "recentDiseaseAnalyses": disease_history[-5:] if disease_history else [],
            "latestNDVI": latest_ndvi,
            "currentWeather": weather,
            "activeWeatherAlerts": weather.get("alerts", []),
            "latestRecommendation": latest_rec,
            "summaryObservations": observations
        }


report_service = ReportService()
