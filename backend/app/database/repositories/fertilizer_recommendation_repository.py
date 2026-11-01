import uuid
from typing import Optional, List, Dict, Any
from app.database.firestore import firestore_db


class FertilizerRecommendationRepository:
    COLLECTION = "fertilizer_recommendations"

    async def create(self, farm_id: str, user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        fert_id = data.get("fertRecId") or f"fert_{uuid.uuid4().hex[:10]}"
        data["fertRecId"] = fert_id
        data["farmId"] = farm_id
        data["userId"] = user_id
        return await firestore_db.create_document(self.COLLECTION, fert_id, data)

    async def get_by_farm(self, farm_id: str) -> List[Dict[str, Any]]:
        return await firestore_db.query_documents(self.COLLECTION, [("farmId", "==", farm_id)])


fertilizer_recommendation_repo = FertilizerRecommendationRepository()
