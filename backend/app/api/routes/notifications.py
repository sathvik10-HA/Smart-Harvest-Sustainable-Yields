from fastapi import APIRouter, Depends
from app.core.security import get_current_user, UserToken
from app.services.notification_service import notification_service
from app.utils.response import success_response

router = APIRouter(prefix="/notifications", tags=["Notifications"])

@router.get("", summary="Get all notifications for authenticated user")
async def get_notifications(current_user: UserToken = Depends(get_current_user)):
    notifs = await notification_service.get_user_notifications(current_user.uid)
    return success_response(data=notifs, message="User notifications retrieved successfully.")

@router.patch("/{id}/read", summary="Mark notification as read")
async def mark_notification_read(
    id: str,
    current_user: UserToken = Depends(get_current_user)
):
    updated = await notification_service.mark_as_read(current_user.uid, id)
    return success_response(data=updated, message="Notification marked as read.")
