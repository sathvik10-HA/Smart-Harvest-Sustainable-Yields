from fastapi import APIRouter, Depends
from app.core.security import get_current_user, UserToken
from app.schemas.user import UserUpdate, UserLanguageUpdate
from app.services.user_service import user_service
from app.utils.response import success_response

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/me", summary="Get authenticated user profile")
async def get_my_profile(current_user: UserToken = Depends(get_current_user)):
    profile = await user_service.get_or_create_user(
        user_id=current_user.uid,
        email=current_user.email,
        name=current_user.name,
        role=current_user.role
    )
    return success_response(data=profile, message="User profile retrieved.")

@router.put("/me", summary="Update user profile")
async def update_my_profile(
    data: UserUpdate,
    current_user: UserToken = Depends(get_current_user)
):
    updated = await user_service.update_profile(current_user.uid, data)
    return success_response(data=updated, message="User profile updated successfully.")

@router.patch("/me/language", summary="Update preferred language code")
async def update_my_language(
    data: UserLanguageUpdate,
    current_user: UserToken = Depends(get_current_user)
):
    updated = await user_service.update_language(current_user.uid, data)
    return success_response(data=updated, message="Preferred language updated successfully.")
