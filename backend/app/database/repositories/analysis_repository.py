import uuid
from typing import Optional, List, Dict, Any
from app.database.firestore import firestore_db

class AnalysisRepository:
    DISEASE_COLL = "crop_analysis"
    SATELLITE_COLL = "satellite_images"
    RECOMMENDATION_COLL = "recommendations"

    async def save_disease_analysis(self, user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        analysis_id = data.get("analysisId") or f"disease_{uuid.uuid4().hex[:10]}"
        data["analysisId"] = analysis_id
        data["userId"] = user_id
        data["type"] = "DISEASE"
        return await firestore_db.create_document(self.DISEASE_COLL, analysis_id, data)

    async def get_disease_analysis(self, analysis_id: str) -> Optional[Dict[str, Any]]:
        return await firestore_db.get_document(self.DISEASE_COLL, analysis_id)

    async def get_user_disease_history(self, user_id: str, farm_id: Optional[str] = None) -> List[Dict[str, Any]]:
        filters = [("userId", "==", user_id)]
        if farm_id:
            filters.append(("farmId", "==", farm_id))
        return await firestore_db.query_documents(self.DISEASE_COLL, filters)

    async def save_satellite_analysis(self, user_id: str, farm_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        analysis_id = data.get("analysisId") or f"ndvi_{uuid.uuid4().hex[:10]}"
        data["analysisId"] = analysis_id
        data["userId"] = user_id
        data["farmId"] = farm_id
        data["type"] = "NDVI_SATELLITE"
        return await firestore_db.create_document(self.SATELLITE_COLL, analysis_id, data)

    async def get_farm_satellite_history(self, farm_id: str) -> List[Dict[str, Any]]:
        return await firestore_db.query_documents(self.SATELLITE_COLL, [("farmId", "==", farm_id)])

    async def save_recommendation(self, user_id: str, farm_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        rec_id = data.get("recommendationId") or f"rec_{uuid.uuid4().hex[:10]}"
        data["recommendationId"] = rec_id
        data["userId"] = user_id
        data["farmId"] = farm_id
        data["type"] = "RECOMMENDATION"
        return await firestore_db.create_document(self.RECOMMENDATION_COLL, rec_id, data)

    async def get_farm_recommendations(self, farm_id: str) -> List[Dict[str, Any]]:
        return await firestore_db.query_documents(self.RECOMMENDATION_COLL, [("farmId", "==", farm_id)])


analysis_repo = AnalysisRepository()
