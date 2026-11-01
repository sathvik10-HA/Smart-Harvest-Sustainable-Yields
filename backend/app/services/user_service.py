from typing import Dict, Any, Optional
from app.database.repositories.user_repository import user_repo
from app.schemas.user import UserUpdate, UserLanguageUpdate
from app.core.exceptions import NotFoundException, BadRequestException

SUPPORTED_LANGUAGES = ["en", "kn", "hi", "te", "ta", "ml", "mr"]

class UserService:
    async def get_or_create_user(self, user_id: str, email: str, name: str = "", role: str = "FARMER") -> Dict[str, Any]:
        user = await user_repo.get_by_id(user_id)
        if not user:
            user_data = {
                "userId": user_id,
                "name": name or email.split("@")[0],
                "email": email,
                "phone": "",
                "role": role,
                "preferredLanguage": "en"
            }
            user = await user_repo.create_user(user_id, user_data)
        return user

    async def update_profile(self, user_id: str, update_data: UserUpdate) -> Dict[str, Any]:
        existing = await user_repo.get_by_id(user_id)
        if not existing:
            raise NotFoundException("User profile not found")

        updates = update_data.model_dump(exclude_unset=True)
        if "preferredLanguage" in updates and updates["preferredLanguage"] not in SUPPORTED_LANGUAGES:
            raise BadRequestException(f"Unsupported language code '{updates['preferredLanguage']}'. Supported: {SUPPORTED_LANGUAGES}")

        updated = await user_repo.update_user(user_id, updates)
        return updated or existing

    async def update_language(self, user_id: str, lang_data: UserLanguageUpdate) -> Dict[str, Any]:
        if lang_data.preferredLanguage not in SUPPORTED_LANGUAGES:
            raise BadRequestException(f"Unsupported language code '{lang_data.preferredLanguage}'. Supported: {SUPPORTED_LANGUAGES}")

        updated = await user_repo.update_user(user_id, {"preferredLanguage": lang_data.preferredLanguage})
        return updated or {"userId": user_id, "preferredLanguage": lang_data.preferredLanguage}


user_service = UserService()
