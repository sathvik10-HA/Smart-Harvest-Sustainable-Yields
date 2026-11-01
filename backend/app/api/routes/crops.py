from fastapi import APIRouter, Depends, status
from app.core.security import get_current_user, UserToken
from app.schemas.crop import CropCreate, CropUpdate
from app.services.crop_service import crop_service
from app.utils.response import success_response

router = APIRouter(tags=["Crops"])

@router.post("/farms/{farm_id}/crops", status_code=status.HTTP_201_CREATED, summary="Add crop to farm")
async def create_crop(
    farm_id: str,
    data: CropCreate,
    current_user: UserToken = Depends(get_current_user)
):
    crop = await crop_service.create_crop(current_user.uid, farm_id, data)
    return success_response(data=crop, message="Crop registered successfully.", status_code=201)

@router.get("/farms/{farm_id}/crops", summary="Get all crops for a farm")
async def get_farm_crops(
    farm_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    crops = await crop_service.get_crops_by_farm(current_user.uid, farm_id)
    return success_response(data=crops, message="Farm crops retrieved successfully.")

@router.get("/crops/{crop_id}", summary="Get crop details by ID")
async def get_crop(
    crop_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    crop = await crop_service.get_crop_by_id(current_user.uid, crop_id)
    return success_response(data=crop, message="Crop details retrieved.")

@router.put("/crops/{crop_id}", summary="Update crop details")
async def update_crop(
    crop_id: str,
    data: CropUpdate,
    current_user: UserToken = Depends(get_current_user)
):
    updated = await crop_service.update_crop(current_user.uid, crop_id, data)
    return success_response(data=updated, message="Crop updated successfully.")

@router.delete("/crops/{crop_id}", summary="Delete crop")
async def delete_crop(
    crop_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    await crop_service.delete_crop(current_user.uid, crop_id)
    return success_response(data=None, message="Crop deleted successfully.")
