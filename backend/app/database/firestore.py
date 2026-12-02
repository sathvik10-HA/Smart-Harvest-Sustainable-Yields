import os
import datetime
from typing import Dict, Any, List, Optional
from app.core.firebase import admin_sdk_has_credential, firebase_app
from app.core.logging import logger

# In-memory storage fallback when Firebase Admin service account is not provided
_in_memory_db: Dict[str, Dict[str, Any]] = {
    "users": {},
    "farmers": {},
    "farms": {},
    "crops": {},
    "crop_analysis": {},
    "satellite_images": {},
    "sensor_data": {},
    "soil_data": {},
    "weather_data": {},
    "alerts": {},
    "recommendations": {},
    "fertilizer_recommendations": {},
    "irrigation_records": {},
    "notifications": {},
    "reports": {}
}


class FirestoreManager:
    """
    Unified Firestore Database Manager.
    
    Provides:
    - Standardized CRUD operations (Create, Read, Update, Delete)
    - Querying with comparison operators (==, !=, >, >=, <, <=, in, array_contains)
    - Sorting and pagination limits
    - Relational queries (parent-child lookups, join hydration, cascade deletions)
    - Dual execution: Native Google Cloud Firestore Admin SDK with graceful in-memory fallback
    """

    def __init__(self):
        self._db = None
        # Only ask Firestore for a client when the app really holds a service-account
        # key. Presence of a key file on disk is not enough (wrong project, or a path
        # that does not resolve), and `app.credential is not None` does not either:
        # initialize_app() substitutes ApplicationDefault, which is resolved lazily by
        # firestore.client() through ~12s of Compute Engine metadata probing.
        if admin_sdk_has_credential(firebase_app):
            try:
                from firebase_admin import firestore
                self._db = firestore.client(app=firebase_app)
                logger.info("Firestore client connected successfully using Admin credentials.")
            except Exception as e:
                logger.warning(f"Could not connect to Firestore client: {e}. Using in-memory fallback store.")
        elif firebase_app:
            logger.info("Firebase initialized in client-auth mode (ID token verification enabled; in-memory store for backend data).")

    def get_collection(self, collection_name: str):
        return collection_name

    # ── CRUD 1: CREATE ──────────────────────────────────────────────
    async def create_document(self, collection_name: str, doc_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create or overwrite a document with a specific ID."""
        doc_copy = dict(data)
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()
        if "createdAt" not in doc_copy:
            doc_copy["createdAt"] = now
        doc_copy["updatedAt"] = now

        if self._db:
            try:
                self._db.collection(collection_name).document(doc_id).set(doc_copy)
                return doc_copy
            except Exception as e:
                logger.error(f"Firestore set error for {collection_name}/{doc_id}: {e}. Storing in memory fallback.")

        if collection_name not in _in_memory_db:
            _in_memory_db[collection_name] = {}
        _in_memory_db[collection_name][doc_id] = doc_copy
        return doc_copy

    # ── CRUD 2: READ (Single) ───────────────────────────────────────
    async def get_document(self, collection_name: str, doc_id: str) -> Optional[Dict[str, Any]]:
        """Get a single document by its ID."""
        if self._db:
            try:
                doc = self._db.collection(collection_name).document(doc_id).get()
                if doc.exists:
                    return doc.to_dict()
                return None
            except Exception as e:
                logger.error(f"Firestore get error for {collection_name}/{doc_id}: {e}. Checking in-memory.")

        return _in_memory_db.get(collection_name, {}).get(doc_id)

    # ── CRUD 3: UPDATE ──────────────────────────────────────────────
    async def update_document(self, collection_name: str, doc_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Update fields of an existing document."""
        update_data = dict(data)
        update_data["updatedAt"] = datetime.datetime.now(datetime.timezone.utc).isoformat()

        if self._db:
            try:
                self._db.collection(collection_name).document(doc_id).update(update_data)
                return await self.get_document(collection_name, doc_id)
            except Exception as e:
                logger.error(f"Firestore update error for {collection_name}/{doc_id}: {e}")

        existing = await self.get_document(collection_name, doc_id)
        if existing:
            existing.update(update_data)
            if collection_name not in _in_memory_db:
                _in_memory_db[collection_name] = {}
            _in_memory_db[collection_name][doc_id] = existing
            return existing
        return None

    # ── CRUD 4: DELETE ──────────────────────────────────────────────
    async def delete_document(self, collection_name: str, doc_id: str) -> bool:
        """Delete a document by its ID."""
        if self._db:
            try:
                self._db.collection(collection_name).document(doc_id).delete()
            except Exception as e:
                logger.error(f"Firestore delete error for {collection_name}/{doc_id}: {e}")

        if collection_name in _in_memory_db and doc_id in _in_memory_db[collection_name]:
            del _in_memory_db[collection_name][doc_id]
            return True
        return True

    # ── QUERY & FILTERING (WITH SORTING & LIMIT) ───────────────────
    async def query_documents(
        self,
        collection_name: str,
        filters: List[tuple],
        order_by: Optional[str] = None,
        descending: bool = False,
        limit: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """
        Filter documents in a collection.
        filters: List of (field, op, val) tuples, e.g. [("farmId", "==", "farm_123")]
        Supported operators: '==', '!=', '>', '>=', '<', '<=', 'in', 'array_contains'
        """
        if self._db:
            try:
                from google.cloud.firestore_v1.base_query import FieldFilter
                from google.cloud.firestore import Query
                q = self._db.collection(collection_name)

                for field, op, val in filters:
                    q = q.where(filter=FieldFilter(field, op, val))

                if order_by:
                    dir_flag = Query.DESCENDING if descending else Query.ASCENDING
                    q = q.order_by(order_by, direction=dir_flag)

                if limit and limit > 0:
                    q = q.limit(limit)

                docs = q.stream()
                return [d.to_dict() for d in docs]
            except Exception as e:
                logger.error(f"Firestore query error on {collection_name}: {e}. Querying in-memory store.")

        # In-memory query implementation with full operators, ordering, and limiting
        coll = _in_memory_db.get(collection_name, {})
        results = []
        for doc_id, doc_data in coll.items():
            match = True
            for field, op, val in filters:
                item_val = doc_data.get(field)
                if op == "==" and item_val != val:
                    match = False
                    break
                elif op == "!=" and item_val == val:
                    match = False
                    break
                elif op == ">" and (item_val is None or item_val <= val):
                    match = False
                    break
                elif op == ">=" and (item_val is None or item_val < val):
                    match = False
                    break
                elif op == "<" and (item_val is None or item_val >= val):
                    match = False
                    break
                elif op == "<=" and (item_val is None or item_val > val):
                    match = False
                    break
                elif op == "in" and item_val not in val:
                    match = False
                    break
                elif op == "array_contains" and (not isinstance(item_val, list) or val not in item_val):
                    match = False
                    break
            if match:
                results.append(dict(doc_data))

        if order_by:
            results.sort(key=lambda d: str(d.get(order_by, "")), reverse=descending)

        if limit and limit > 0:
            results = results[:limit]

        return results

    # ── RELATIONAL OPERATIONS (PARENT-CHILD) ────────────────────────
    async def get_related_documents(
        self,
        child_collection: str,
        foreign_key: str,
        foreign_val: str,
        order_by: Optional[str] = None,
        descending: bool = False,
        limit: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """
        Fetch all child documents matching foreign_key == foreign_val.
        Example: get_related_documents("crops", "farmId", "farm_123")
        """
        return await self.query_documents(
            child_collection,
            [(foreign_key, "==", foreign_val)],
            order_by=order_by,
            descending=descending,
            limit=limit
        )

    async def delete_related_documents(
        self,
        child_collection: str,
        foreign_key: str,
        foreign_val: str
    ) -> int:
        """
        Cascade delete all child documents belonging to a parent entity.
        Example: delete_related_documents("crops", "farmId", "farm_123")
        """
        children = await self.get_related_documents(child_collection, foreign_key, foreign_val)
        count = 0
        for child in children:
            doc_id = (
                child.get("id")
                or child.get(f"{child_collection[:-1]}Id")
                or child.get("cropId")
                or child.get("readingId")
                or child.get("alertId")
                or child.get("analysisId")
            )
            if doc_id:
                await self.delete_document(child_collection, doc_id)
                count += 1
        return count

    async def get_document_with_relations(
        self,
        collection_name: str,
        doc_id: str,
        relations_map: Dict[str, str]
    ) -> Optional[Dict[str, Any]]:
        """
        Hydrate parent document with its related child collections.
        relations_map: {"crops": "farmId", "sensor_data": "farmId", "alerts": "farmId"}
        """
        parent = await self.get_document(collection_name, doc_id)
        if not parent:
            return None

        result = dict(parent)
        for child_col, fk in relations_map.items():
            result[child_col] = await self.get_related_documents(child_col, fk, doc_id)

        return result


# Singleton instance shared across repositories and services
firestore_db = FirestoreManager()
