from fastapi import APIRouter, Depends

from app.database.firebase_config import verify_firebase_token

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.get("/me")
def get_current_user_profile(user: dict = Depends(verify_firebase_token)):
    return {
        "uid": user.get("uid"),
        "email": user.get("email"),
        "authenticated": True
    }
