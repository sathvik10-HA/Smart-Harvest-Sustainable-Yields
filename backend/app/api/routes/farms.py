from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, status, HTTPException
from app.core.security import get_current_user, UserToken
from app.schemas.farm import FarmCreate, FarmUpdate, FieldBoundary, FieldBoundaryResponse
from app.services.farm_service import farm_service
from app.utils.geo_utils import calculate_area_hectares, calculate_area_acres, calculate_perimeter_meters
from app.utils.response import success_response

router = APIRouter(prefix="/farms", tags=["Farms"])

# Fast in-memory boundary cache + persistent store
_boundaries_store: Dict[str, Dict[str, Any]] = {}

@router.post("/boundary", summary="Save field boundary polygon and calculate geodesic area with Shapely & PyProj")
async def save_boundary(data: FieldBoundary):
    geojson_dict = data.geometry.model_dump() if hasattr(data.geometry, "model_dump") else data.geometry.dict()
    
    # Geodesic area calculation on WGS84 ellipsoid
    area_ha = calculate_area_hectares(geojson_dict)
    area_ac = calculate_area_acres(geojson_dict)
    perimeter_m = calculate_perimeter_meters(geojson_dict)

    record = {
        "status": "saved",
        "farm_id": data.farm_id,
        "geometry": geojson_dict,
        "area_hectares": area_ha,
        "area_acres": area_ac,
        "perimeter_meters": perimeter_m,
        "farmName": data.farmName or f"Farm #{data.farm_id}",
        "cropType": data.cropType or "Rice (Paddy)"
    }
    _boundaries_store[data.farm_id] = record

    # Also sync with farm database service if available
    try:
        await farm_service.save_farm_boundary("dev_farmer_123", data.farm_id, geojson_dict, area_ac)
    except Exception:
        pass

    return record


@router.get("/{farm_id}/boundary", summary="Get stored GeoJSON field boundary polygon")
async def get_boundary(farm_id: str):
    if farm_id in _boundaries_store:
        return _boundaries_store[farm_id]

    # Realistic default polygon around Mandya research station (lat 12.5218, lon 76.8951)
    default_geom = {
        "type": "Polygon",
        "coordinates": [
            [
                [76.8935, 12.5205],
                [76.8975, 12.5208],
                [76.8972, 12.5245],
                [76.8932, 12.5240],
                [76.8935, 12.5205]
            ]
        ]
    }
    area_ha = calculate_area_hectares(default_geom)
    area_ac = calculate_area_acres(default_geom)
    perimeter_m = calculate_perimeter_meters(default_geom)

    return {
        "farm_id": farm_id,
        "geometry": default_geom,
        "area_hectares": area_ha,
        "area_acres": area_ac,
        "perimeter_meters": perimeter_m,
        "farmName": "Mandya Field #1",
        "cropType": "Rice (Paddy)"
    }


@router.post("", status_code=status.HTTP_201_CREATED, summary="Create a new farm")
async def create_farm(
    data: FarmCreate,
    current_user: UserToken = Depends(get_current_user)
):
    farm = await farm_service.create_farm(current_user.uid, data)
    return success_response(data=farm, message="Farm created successfully.", status_code=201)


@router.get("", summary="Get all farms for authenticated user")
async def list_farms(current_user: UserToken = Depends(get_current_user)):
    farms = await farm_service.get_user_farms(current_user.uid)
    return success_response(data=farms, message="Farms retrieved successfully.")


@router.get("/{farm_id}", summary="Get farm by ID")
async def get_farm(
    farm_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    farm = await farm_service.get_farm_by_id(current_user.uid, farm_id)
    return success_response(data=farm, message="Farm retrieved successfully.")


@router.put("/{farm_id}", summary="Update farm details")
async def update_farm(
    farm_id: str,
    data: FarmUpdate,
    current_user: UserToken = Depends(get_current_user)
):
    updated = await farm_service.update_farm(current_user.uid, farm_id, data)
    return success_response(data=updated, message="Farm updated successfully.")


@router.delete("/{farm_id}", summary="Delete farm")
async def delete_farm(
    farm_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    await farm_service.delete_farm(current_user.uid, farm_id)
    return success_response(data=None, message="Farm deleted successfully.")


# ══════════════════════════════════════════════════════════════════════
# RELATIONAL OPERATIONS (FARM -> CHILD ENTITIES)
# ══════════════════════════════════════════════════════════════════════

@router.get("/{farm_id}/overview", summary="Get full farm overview with hydrated relations (crops, sensors, alerts)")
async def get_farm_overview(
    farm_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    overview = await farm_service.get_farm_overview(current_user.uid, farm_id)
    return success_response(data=overview, message="Farm overview with relations retrieved successfully.")


@router.get("/{farm_id}/sensors", summary="Get sensor readings for a specific farm")
async def get_farm_sensors(
    farm_id: str,
    limit: int = 10,
    current_user: UserToken = Depends(get_current_user)
):
    await farm_service.get_farm_by_id(current_user.uid, farm_id)
    from app.database.repositories.sensor_data_repository import sensor_data_repo
    readings = await sensor_data_repo.get_latest_by_farm(farm_id, limit=limit)
    return success_response(data=readings, message="Sensor readings retrieved successfully.")


@router.post("/{farm_id}/sensors", status_code=status.HTTP_201_CREATED, summary="Record a sensor reading for a farm")
async def create_farm_sensor_reading(
    farm_id: str,
    payload: Dict[str, Any],
    current_user: UserToken = Depends(get_current_user)
):
    await farm_service.get_farm_by_id(current_user.uid, farm_id)
    from app.database.repositories.sensor_data_repository import sensor_data_repo
    reading = await sensor_data_repo.create(farm_id, current_user.uid, payload)
    return success_response(data=reading, message="Sensor reading recorded successfully.", status_code=201)


@router.get("/{farm_id}/alerts", summary="Get all alerts for a specific farm")
async def get_farm_alerts(
    farm_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    await farm_service.get_farm_by_id(current_user.uid, farm_id)
    from app.database.repositories.alert_repository import alert_repo
    alerts = await alert_repo.get_by_farm(farm_id)
    return success_response(data=alerts, message="Farm alerts retrieved successfully.")


@router.post("/{farm_id}/alerts", status_code=status.HTTP_201_CREATED, summary="Create an alert for a specific farm")
async def create_farm_alert(
    farm_id: str,
    payload: Dict[str, Any],
    current_user: UserToken = Depends(get_current_user)
):
    await farm_service.get_farm_by_id(current_user.uid, farm_id)
    from app.database.repositories.alert_repository import alert_repo
    payload["farmId"] = farm_id
    alert = await alert_repo.create(current_user.uid, payload)
    return success_response(data=alert, message="Alert created successfully.", status_code=201)


@router.patch("/{farm_id}/alerts/{alert_id}/read", summary="Mark an alert as read")
async def mark_alert_read(
    farm_id: str,
    alert_id: str,
    current_user: UserToken = Depends(get_current_user)
):
    await farm_service.get_farm_by_id(current_user.uid, farm_id)
    from app.database.repositories.alert_repository import alert_repo
    updated = await alert_repo.mark_as_read(alert_id)
    return success_response(data=updated, message="Alert marked as read.")
