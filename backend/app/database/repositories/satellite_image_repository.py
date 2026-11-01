import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.database.firestore import firestore_db


class SatelliteImageRepository:
    COLLECTION = "satellite_images"

    async def create(
        self,
        farm_id: str,
        user_id: str,
        data: Dict[str, Any],
    ) -> Dict[str, Any]:
        """
        Create a satellite image document in Firestore.
        """

        if not farm_id:
            raise ValueError("farm_id is required")

        if not user_id:
            raise ValueError("user_id is required")

        # Don't modify the original dictionary passed by the caller
        document = dict(data)

        image_id = document.get("imageId")

        if not image_id:
            image_id = f"sat_{uuid.uuid4().hex[:10]}"

        document["imageId"] = image_id
        document["farmId"] = farm_id
        document["userId"] = user_id

        # Store creation timestamp
        if "createdAt" not in document:
            document["createdAt"] = datetime.now(timezone.utc).isoformat()

        return await firestore_db.create_document(
            self.COLLECTION,
            image_id,
            document,
        )

    async def get_by_farm(
        self,
        farm_id: str,
    ) -> List[Dict[str, Any]]:
        """
        Get all satellite images belonging to a farm.
        """

        if not farm_id:
            raise ValueError("farm_id is required")

        return await firestore_db.query_documents(
            self.COLLECTION,
            [
                ("farmId", "==", farm_id),
            ],
        )

    async def get_by_image_id(
        self,
        image_id: str,
    ) -> Optional[Dict[str, Any]]:
        """
        Get a single satellite image by image ID.
        """

        if not image_id:
            raise ValueError("image_id is required")

        documents = await firestore_db.query_documents(
            self.COLLECTION,
            [
                ("imageId", "==", image_id),
            ],
        )

        return documents[0] if documents else None

    async def delete(
        self,
        image_id: str,
    ) -> bool:
        """
        Delete a satellite image document.
        """

        if not image_id:
            raise ValueError("image_id is required")

        return await firestore_db.delete_document(
            self.COLLECTION,
            image_id,
        )


satellite_image_repo = SatelliteImageRepository()