import uuid
from typing import Optional, List, Dict, Any
from app.database.firestore import firestore_db

class NotificationRepository:
    COLLECTION = "notifications"

    async def create(self, user_id: str, title: str, message: str, notif_type: str = "SYSTEM", severity: str = "INFO") -> Dict[str, Any]:
        notif_id = f"notif_{uuid.uuid4().hex[:10]}"
        data = {
            "notificationId": notif_id,
            "userId": user_id,
            "title": title,
            "message": message,
            "type": notif_type,
            "severity": severity,
            "read": False
        }
        return await firestore_db.create_document(self.COLLECTION, notif_id, data)

    async def get_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        return await firestore_db.query_documents(self.COLLECTION, [("userId", "==", user_id)])

    async def mark_as_read(self, notif_id: str) -> Optional[Dict[str, Any]]:
        return await firestore_db.update_document(self.COLLECTION, notif_id, {"read": True})


notification_repo = NotificationRepository()
