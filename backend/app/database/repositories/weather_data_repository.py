import uuid
from typing import Optional, List, Dict, Any
from app.database.firestore import firestore_db


class WeatherDataRepository:
    COLLECTION = "weather_data"

    async def create(self, farm_id: str, user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        weather_id = data.get("weatherId") or f"weather_{uuid.uuid4().hex[:10]}"
        data["weatherId"] = weather_id
        data["farmId"] = farm_id
        data["userId"] = user_id
        return await firestore_db.create_document(self.COLLECTION, weather_id, data)

    async def get_by_farm(self, farm_id: str) -> List[Dict[str, Any]]:
        return await firestore_db.query_documents(self.COLLECTION, [("farmId", "==", farm_id)])

    async def get_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        return await firestore_db.query_documents(self.COLLECTION, [("userId", "==", user_id)])


weather_data_repo = WeatherDataRepository()
