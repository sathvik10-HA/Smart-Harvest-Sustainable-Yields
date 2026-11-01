import uuid
from typing import Optional, List, Dict, Any
from app.database.firestore import firestore_db

class FarmRepository:
    COLLECTION = "farms"

    async def create(self, user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        farm_id = f"farm_{uuid.uuid4().hex[:10]}"
        data["farmId"] = farm_id
        data["userId"] = user_id
        return await firestore_db.create_document(self.COLLECTION, farm_id, data)

    async def get_by_id(self, farm_id: str) -> Optional[Dict[str, Any]]:
        return await firestore_db.get_document(self.COLLECTION, farm_id)

    async def get_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        return await firestore_db.query_documents(self.COLLECTION, [("userId", "==", user_id)])

    async def update(self, farm_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        return await firestore_db.update_document(self.COLLECTION, farm_id, data)

    async def delete(self, farm_id: str) -> bool:
        return await firestore_db.delete_document(self.COLLECTION, farm_id)


farm_repo = FarmRepository()
