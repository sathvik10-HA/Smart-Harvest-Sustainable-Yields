from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
import datetime

from app.schemas.schemas import FarmCreate, FarmResponse
from app.database.firebase_config import verify_firebase_token, db

router = APIRouter(prefix="/farms", tags=["Farms"])

@router.post("", response_model=FarmResponse)
def create_farm(farm: FarmCreate, user: dict = Depends(verify_firebase_token)):
    user_id = user["uid"]
    farm_doc = farm.model_dump()
    farm_doc["user_id"] = user_id
    farm_doc["created_at"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    farm_doc["sowing_date"] = farm_doc.get("sowing_date") or datetime.date.today().isoformat()

    if db:
        doc_ref = db.collection("farms").document()
        farm_id = doc_ref.id
        farm_doc["id"] = farm_id
        doc_ref.set(farm_doc)
    else:
        farm_doc["id"] = "FARM_DEMO_01"

    return farm_doc

@router.get("", response_model=List[FarmResponse])
def get_user_farms(user: dict = Depends(verify_firebase_token)):
    user_id = user["uid"]
    if db:
        docs = db.collection("farms").where("user_id", "==", user_id).stream()
        farms = []
        for d in docs:
            data = d.to_dict()
            data["id"] = d.id
            farms.append(data)
        if farms:
            return farms

    # Return default demo farm if none in database
    return [
        {
            "id": "FARM_DEMO_01",
            "user_id": user_id,
            "name": "Mandya Field Block #1",
            "crop_type": "Rice (Paddy)",
            "growth_stage": "Tillering",
            "boundary": [
                {"latitude": 12.9716, "longitude": 77.5946},
                {"latitude": 12.9726, "longitude": 77.5956},
                {"latitude": 12.9736, "longitude": 77.5946}
            ],
            "area_hectares": 2.45,
            "sowing_date": "2026-06-15",
            "state": "Karnataka",
            "village": "Mandya",
            "notes": "Healthy Paddy crop block",
            "created_at": datetime.datetime.now(datetime.timezone.utc).isoformat()
        }
    ]

@router.get("/{farm_id}", response_model=FarmResponse)
def get_farm(farm_id: str, user: dict = Depends(verify_firebase_token)):
    if db:
        doc = db.collection("farms").document(farm_id).get()
        if doc.exists:
            data = doc.to_dict()
            data["id"] = doc.id
            return data
    
    return {
        "id": farm_id,
        "user_id": user["uid"],
        "name": "Mandya Field Block #1",
        "crop_type": "Rice (Paddy)",
        "growth_stage": "Tillering",
        "boundary": [
            {"latitude": 12.9716, "longitude": 77.5946},
            {"latitude": 12.9726, "longitude": 77.5956},
            {"latitude": 12.9736, "longitude": 77.5946}
        ],
        "area_hectares": 2.45,
        "sowing_date": "2026-06-15",
        "state": "Karnataka",
        "village": "Mandya",
        "notes": "Healthy Paddy crop block",
        "created_at": datetime.datetime.now(datetime.timezone.utc).isoformat()
    }

@router.delete("/{farm_id}")
def delete_farm(farm_id: str, user: dict = Depends(verify_firebase_token)):
    if db:
        db.collection("farms").document(farm_id).delete()
    return {"status": "success", "message": f"Farm {farm_id} deleted."}
