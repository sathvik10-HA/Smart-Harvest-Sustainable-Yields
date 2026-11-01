import uuid
from typing import Optional, List, Dict, Any
from app.database.firestore import firestore_db


class AlertRepository:
    COLLECTION = "alerts"

    async def create(self, user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        alert_id = data.get("alertId") or f"alert_{uuid.uuid4().hex[:10]}"
        data["alertId"] = alert_id
        data["userId"] = user_id
        data["isRead"] = data.get("isRead", False)
        return await firestore_db.create_document(self.COLLECTION, alert_id, data)

    async def get_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        return await firestore_db.query_documents(self.COLLECTION, [("userId", "==", user_id)])

    async def get_by_farm(self, farm_id: str) -> List[Dict[str, Any]]:
        return await firestore_db.query_documents(self.COLLECTION, [("farmId", "==", farm_id)])

    async def mark_as_read(self, alert_id: str) -> Optional[Dict[str, Any]]:
        return await firestore_db.update_document(self.COLLECTION, alert_id, {"isRead": True})

    async def delete(self, alert_id: str) -> bool:
        return await firestore_db.delete_document(self.COLLECTION, alert_id)


alert_repo = AlertRepository()
