from typing import List, Dict, Any, Optional
from app.database.repositories.notification_repository import notification_repo
from app.core.exceptions import NotFoundException

class NotificationService:
    async def get_user_notifications(self, user_id: str) -> List[Dict[str, Any]]:
        notifs = await notification_repo.get_by_user(user_id)
        if not notifs:
            # Seed default welcome notification if user has no notifications yet
            welcome_notif = await notification_repo.create(
                user_id,
                title="Welcome to Smart Harvest",
                message="Your spectral crop guardianship system is ready.",
                notif_type="SYSTEM",
                severity="INFO"
            )
            return [welcome_notif]
        return notifs

    async def mark_as_read(self, user_id: str, notification_id: str) -> Dict[str, Any]:
        updated = await notification_repo.mark_as_read(notification_id)
        if not updated:
            raise NotFoundException(f"Notification with ID '{notification_id}' not found.")
        return updated


notification_service = NotificationService()
