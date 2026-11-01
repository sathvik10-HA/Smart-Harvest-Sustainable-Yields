from fastapi import APIRouter, Depends
from app.core.security import get_current_user, UserToken
from app.services.user_service import user_service
from app.utils.response import success_response

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.get("/verify", summary="Verify Firebase Auth token")
async def verify_token(current_user: UserToken = Depends(get_current_user)):
    user = await user_service.get_or_create_user(
        user_id=current_user.uid,
        email=current_user.email,
        name=current_user.name,
        role=current_user.role
    )
    return success_response(data=user, message="Firebase ID token verified successfully.")
