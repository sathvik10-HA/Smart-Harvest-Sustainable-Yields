import uuid
from typing import Optional, List, Dict, Any
from app.database.firestore import firestore_db


class FarmerRepository:
    COLLECTION = "farmers"

    async def create(self, user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        farmer_id = data.get("farmerId") or f"farmer_{uuid.uuid4().hex[:10]}"
        data["farmerId"] = farmer_id
        data["userId"] = user_id
        return await firestore_db.create_document(self.COLLECTION, farmer_id, data)

    async def get_by_id(self, farmer_id: str) -> Optional[Dict[str, Any]]:
        return await firestore_db.get_document(self.COLLECTION, farmer_id)

    async def get_by_user(self, user_id: str) -> Optional[Dict[str, Any]]:
        results = await firestore_db.query_documents(self.COLLECTION, [("userId", "==", user_id)])
        return results[0] if results else None

    async def update(self, farmer_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        return await firestore_db.update_document(self.COLLECTION, farmer_id, data)


farmer_repo = FarmerRepository()
