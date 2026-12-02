from typing import Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, Header
from starlette.concurrency import run_in_threadpool
from app.core.security import get_current_user, verify_firebase_token_payload, UserToken
from app.services.disease_service import disease_service
from app.utils.response import success_response
from app.core.logging import logger

router = APIRouter(prefix="/disease", tags=["AI Disease Detection"])

async def get_optional_user(authorization: Optional[str] = Header(None)) -> Optional[UserToken]:
    """Returns authenticated user if token is valid, otherwise dev/anonymous user without failing."""
    if not authorization:
        return UserToken(uid="anonymous_farmer", email="farmer@smartharvest.org", role="FARMER", name="Farmer")
    
    if not authorization.startswith("Bearer "):
        return UserToken(uid="anonymous_farmer", email="farmer@smartharvest.org", role="FARMER", name="Farmer")

    token = authorization.split("Bearer ")[1].strip()
    if token in ["mock_token", "dev_token", "test_token", ""]:
        return UserToken(uid="dev_farmer_123", email="farmer@smartharvest.org", role="FARMER", name="Demo Farmer")

    # The shared verifier handles credential-less initialization, caches Google's
    # certificates, and rejects stale tokens before touching the network. Calling
    # firebase-admin directly here would stall the event loop on the same metadata
    # probe that security.py already avoids.
    try:
        decoded_token = await run_in_threadpool(verify_firebase_token_payload, token)
        return UserToken(
            uid=decoded_token.get("uid") or decoded_token.get("sub", "anonymous_farmer"),
            email=decoded_token.get("email", ""),
            role=decoded_token.get("role", "FARMER"),
            name=decoded_token.get("name", "Farmer")
        )
    except Exception as e:
        logger.debug(f"Optional auth token verify failed ({e}), proceeding as guest farmer.")
        return UserToken(uid="anonymous_farmer", email="farmer@smartharvest.org", role="FARMER", name="Farmer")


@router.post("/analyze", summary="Analyze leaf image for crop disease with AI Vision Model")
async def analyze_disease(
    image: UploadFile = File(...),
    cropType: Optional[str] = Form(None),
    farmId: Optional[str] = Form(None),
    cropId: Optional[str] = Form(None),
    current_user: Optional[UserToken] = Depends(get_optional_user)
):
    file_bytes = await image.read()
    user_id = current_user.uid if current_user else "anonymous_farmer"
    
    result = await disease_service.analyze_crop_disease(
        user_id=user_id,
        file_bytes=file_bytes,
        filename=image.filename or "leaf.jpg",
        content_type=image.content_type or "image/jpeg",
        crop_type=cropType,
        farm_id=farmId,
        crop_id=cropId
    )
    return success_response(data=result, message="Crop disease analysis completed successfully.")


@router.get("/history", summary="Get user disease analysis history")
async def get_disease_history(
    farmId: Optional[str] = None,
    current_user: UserToken = Depends(get_current_user)
):
    history = await disease_service.get_disease_history(current_user.uid, farm_id=farmId)
    return success_response(data=history, message="Disease analysis history retrieved.")
