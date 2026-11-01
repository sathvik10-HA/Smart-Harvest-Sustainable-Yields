import uuid
from typing import Optional, List, Dict, Any
from app.database.firestore import firestore_db

class CropRepository:
    COLLECTION = "crops"

    async def create(self, farm_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        crop_id = f"crop_{uuid.uuid4().hex[:10]}"
        data["cropId"] = crop_id
        data["farmId"] = farm_id
        return await firestore_db.create_document(self.COLLECTION, crop_id, data)

    async def get_by_id(self, crop_id: str) -> Optional[Dict[str, Any]]:
        return await firestore_db.get_document(self.COLLECTION, crop_id)

    async def get_by_farm(self, farm_id: str) -> List[Dict[str, Any]]:
        return await firestore_db.query_documents(self.COLLECTION, [("farmId", "==", farm_id)])

    async def update(self, crop_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        return await firestore_db.update_document(self.COLLECTION, crop_id, data)

    async def delete(self, crop_id: str) -> bool:
        return await firestore_db.delete_document(self.COLLECTION, crop_id)


crop_repo = CropRepository()
