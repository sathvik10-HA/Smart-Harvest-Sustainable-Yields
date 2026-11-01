from typing import Optional, Dict, Any
from app.database.firestore import firestore_db

class UserRepository:
    COLLECTION = "users"

    async def get_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        return await firestore_db.get_document(self.COLLECTION, user_id)

    async def create_user(self, user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        data["userId"] = user_id
        return await firestore_db.create_document(self.COLLECTION, user_id, data)

    async def update_user(self, user_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        return await firestore_db.update_document(self.COLLECTION, user_id, data)


user_repo = UserRepository()
