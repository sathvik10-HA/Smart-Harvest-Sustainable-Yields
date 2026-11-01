import uuid
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any

from app.database.firestore import firestore_db


class SensorDataRepository:
    COLLECTION = "sensor_data"

    async def create(
        self,
        farm_id: str,
        user_id: str,
        data: Dict[str, Any],
    ) -> Dict[str, Any]:
        """
        Create a new IoT sensor reading in Firestore.
        """

        if not farm_id:
            raise ValueError("farm_id is required")

        if not user_id:
            raise ValueError("user_id is required")

        # Create a copy so the original data is not modified
        document = dict(data)

        # Generate reading ID if it is not provided
        reading_id = document.get("readingId")

        if not reading_id:
            reading_id = f"sensor_{uuid.uuid4().hex[:10]}"

        document["readingId"] = reading_id
        document["farmId"] = farm_id
        document["userId"] = user_id

        # Add timestamp if not provided by the IoT device
        if "timestamp" not in document:
            document["timestamp"] = datetime.now(timezone.utc).isoformat()

        return await firestore_db.create_document(
            self.COLLECTION,
            reading_id,
            document,
        )

    async def get_by_id(
        self,
        reading_id: str,
    ) -> Optional[Dict[str, Any]]:
        """
        Get one sensor reading using its reading ID.
        """

        if not reading_id:
            raise ValueError("reading_id is required")

        return await firestore_db.get_document(
            self.COLLECTION,
            reading_id,
        )

    async def get_by_farm(
        self,
        farm_id: str,
    ) -> List[Dict[str, Any]]:
        """
        Get all sensor readings for a specific farm.
        """

        if not farm_id:
            raise ValueError("farm_id is required")

        return await firestore_db.query_documents(
            self.COLLECTION,
            [
                ("farmId", "==", farm_id),
            ],
        )

    async def get_by_user(
        self,
        user_id: str,
    ) -> List[Dict[str, Any]]:
        """
        Get all sensor readings belonging to a user.
        """

        if not user_id:
            raise ValueError("user_id is required")

        return await firestore_db.query_documents(
            self.COLLECTION,
            [
                ("userId", "==", user_id),
            ],
        )

    async def get_latest_by_farm(
        self,
        farm_id: str,
        limit: int = 10,
    ) -> List[Dict[str, Any]]:
        """
        Get the latest sensor readings for a farm.

        Note:
        Firestore ordering/limit support must exist in
        firestore_db.query_documents for this to work.
        """

        if not farm_id:
            raise ValueError("farm_id is required")

        if limit <= 0:
            raise ValueError("limit must be greater than 0")

        return await firestore_db.query_documents(
            self.COLLECTION,
            [
                ("farmId", "==", farm_id),
            ],
            order_by="timestamp",
            descending=True,
            limit=limit,
        )


sensor_data_repo = SensorDataRepository()