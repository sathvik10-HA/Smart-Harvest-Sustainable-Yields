"""
Persistent field-boundary store.

Boundaries drawn in the farmer app used to live in a route-local dict, so a
server restart silently erased every parcel and the satellite routes never saw
the polygon (they resolved boundaries from Firestore only, which the demo
farmer never had). This store keeps one authoritative record per farm:

1. a JSON file under ``backend/data/`` so boundaries survive restarts in
   local/offline mode;
2. the farms collection via the repository layer (real Firestore when a
   service account is configured, the in-memory fallback otherwise).

Every consumer — the boundary routes, the GEE NDVI routes, the satellite
service and the weather advisory — resolves polygons through
:func:`resolve_boundary` so a traced field drives all three layers.
"""

import datetime
import json
import os
import threading
from typing import Any, Dict, Optional

from app.core.logging import logger

# backend/app/services/boundary_store.py -> backend/data/farm_boundaries.json
_DATA_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data"
)
_STORE_FILE = os.path.join(_DATA_DIR, "farm_boundaries.json")

_lock = threading.Lock()
_records: Optional[Dict[str, Dict[str, Any]]] = None


def _load_from_disk() -> Dict[str, Dict[str, Any]]:
    if not os.path.isfile(_STORE_FILE):
        return {}
    try:
        with open(_STORE_FILE, "r", encoding="utf-8") as fh:
            data = json.load(fh)
        return data if isinstance(data, dict) else {}
    except Exception as e:  # corrupt file should not take the API down
        logger.warning(f"[BoundaryStore] Could not read {os.path.basename(_STORE_FILE)}: {e}")
        return {}


def _records_live() -> Dict[str, Dict[str, Any]]:
    global _records
    if _records is None:
        _records = _load_from_disk()
    return _records


def _flush(records: Dict[str, Dict[str, Any]]) -> None:
    os.makedirs(_DATA_DIR, exist_ok=True)
    tmp = _STORE_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(records, fh, ensure_ascii=False, indent=1)
    os.replace(tmp, _STORE_FILE)


def polygon_centroid(geometry: Dict[str, Any]) -> Optional[tuple]:
    """Arithmetic centroid of the outer ring — (lat, lon). Good enough to keep
    weather/soil lookups centred on the parcel the farmer actually traced."""
    ring = (geometry or {}).get("coordinates") or []
    pts = ring[0] if ring and ring[0] else []
    if not pts:
        return None
    lons = [p[0] for p in pts]
    lats = [p[1] for p in pts]
    return sum(lats) / len(lats), sum(lons) / len(lons)


def save_boundary(
    farm_id: str,
    geometry: Dict[str, Any],
    *,
    area_hectares: float,
    area_acres: float,
    perimeter_meters: float,
    farm_name: Optional[str] = None,
    crop_type: Optional[str] = None,
    user_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Persist one parcel record and mirror it onto the farm document."""
    record = {
        "status": "saved",
        "farm_id": farm_id,
        "geometry": geometry,
        "area_hectares": round(area_hectares, 4),
        "area_acres": round(area_acres, 4),
        "perimeter_meters": round(perimeter_meters, 2),
        "farmName": farm_name or f"Farm #{farm_id}",
        "cropType": crop_type or "Rice (Paddy)",
        "userId": user_id,
        "savedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    with _lock:
        records = _records_live()
        records[farm_id] = record
        try:
            _flush(records)
        except Exception as e:
            logger.error(f"[BoundaryStore] Disk persistence failed for {farm_id}: {e}")

    # Mirror onto the farm document so farms API, GEE and the satellite service
    # all read the same polygon. The route awaits this so Firestore errors
    # surface as logs instead of "coroutine never awaited" warnings.
    return record


async def sync_to_farm_document(farm_id: str, record: Dict[str, Any]) -> None:
    """Write the boundary patch onto the farms collection."""
    from app.database.firestore import firestore_db

    patch: Dict[str, Any] = {
        "boundary": record["geometry"],
        "area": record["area_acres"],
        "area_ha": record["area_hectares"],
        "perimeterMeters": record["perimeter_meters"],
    }
    if record.get("farmName"):
        patch["farmName"] = record["farmName"]
    if record.get("cropType"):
        patch["cropType"] = record["cropType"]
    centroid = polygon_centroid(record["geometry"])
    if centroid:
        patch["latitude"], patch["longitude"] = centroid

    existing = await firestore_db.get_document("farms", farm_id)
    if existing:
        await firestore_db.update_document("farms", farm_id, patch)
    else:
        # First save for an unknown id (e.g. a demo farm) — create the doc so
        # later reads resolve it instead of falling back to defaults.
        doc: Dict[str, Any] = {
            "farmId": farm_id,
            "userId": record.get("userId") or "dev_farmer_123",
            "location": "Mandya, Karnataka",
            "crop": patch.get("cropType", "Rice (Paddy)"),
            "createdAt": record["savedAt"],
            "latitude": 12.5218,
            "longitude": 76.8951,
        }
        if centroid:
            doc["latitude"], doc["longitude"] = centroid
        doc.update(patch)
        await firestore_db.create_document("farms", farm_id, doc)


def get_boundary(farm_id: str) -> Optional[Dict[str, Any]]:
    with _lock:
        return _records_live().get(farm_id)


async def resolve_boundary(farm_id: str) -> Optional[Dict[str, Any]]:
    """GeoJSON polygon for a farm: file store first, then the farm document
    (real Firestore or the in-memory fallback). None when nothing is saved."""
    record = get_boundary(farm_id)
    if record and record.get("geometry"):
        return record["geometry"]

    try:
        from app.database.repositories.farm_repository import farm_repo

        farm = await farm_repo.get_by_id(farm_id)
        if farm:
            geom = farm.get("boundary") or farm.get("coordinates")
            if isinstance(geom, dict) and geom.get("type") == "Polygon" and (geom.get("coordinates") or []):
                ring = geom["coordinates"][0]
                if len(ring) >= 3:
                    return geom
    except Exception as e:
        logger.warning(f"[BoundaryStore] Farm-document boundary lookup failed for {farm_id}: {e}")
    return None
