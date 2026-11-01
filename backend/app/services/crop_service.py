from typing import List, Dict, Any, Optional
from app.database.repositories.crop_repository import crop_repo
from app.services.farm_service import farm_service
from app.schemas.crop import CropCreate, CropUpdate
from app.core.exceptions import NotFoundException

class CropService:
    async def create_crop(self, user_id: str, farm_id: str, crop_data: CropCreate) -> Dict[str, Any]:
        # Authorize farm access
        await farm_service.get_farm_by_id(user_id, farm_id)
        data = crop_data.model_dump()
        return await crop_repo.create(farm_id, data)

    async def get_crops_by_farm(self, user_id: str, farm_id: str) -> List[Dict[str, Any]]:
        await farm_service.get_farm_by_id(user_id, farm_id)
        return await crop_repo.get_by_farm(farm_id)

    async def get_crop_by_id(self, user_id: str, crop_id: str) -> Dict[str, Any]:
        crop = await crop_repo.get_by_id(crop_id)
        if not crop:
            raise NotFoundException(f"Crop with ID '{crop_id}' not found.")
        
        # Verify farm ownership
        await farm_service.get_farm_by_id(user_id, crop.get("farmId"))
        return crop

    async def update_crop(self, user_id: str, crop_id: str, update_data: CropUpdate) -> Dict[str, Any]:
        crop = await self.get_crop_by_id(user_id, crop_id)
        updates = update_data.model_dump(exclude_unset=True)
        updated = await crop_repo.update(crop_id, updates)
        return updated or crop

    async def delete_crop(self, user_id: str, crop_id: str) -> bool:
        await self.get_crop_by_id(user_id, crop_id)
        return await crop_repo.delete(crop_id)


crop_service = CropService()
