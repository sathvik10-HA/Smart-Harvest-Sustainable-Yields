from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, status
from typing import List
import datetime

from app.schemas.schemas import DiseaseDiagnosisResponse
from app.database.firebase_config import verify_firebase_token, db
from app.ml.disease_detector import disease_classifier

router = APIRouter(prefix="/disease", tags=["Disease Detection"])

@router.post("/detect", response_model=DiseaseDiagnosisResponse)
async def detect_crop_disease(
    file: UploadFile = File(...),
    user: dict = Depends(verify_firebase_token)
):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be a valid image.")

    image_bytes = await file.read()
    diagnosis = disease_classifier.predict(image_bytes)

    recommendation = {
        "preventive_actions": diagnosis.get("preventive_actions", [
            "Maintain proper plant spacing for airflow.",
            "Avoid overhead leaf wetting during irrigation."
        ]),
        "chemical_treatment": diagnosis.get("chemical_treatment", "Consult local agri-extension for copper-based fungicide."),
        "organic_treatment": diagnosis.get("organic_treatment", "Apply Neem seed kernel extract (NSKE 5%) or Trichoderma viride bio-spray.")
    }

    result = {
        "crop": diagnosis["crop"],
        "predicted_disease": diagnosis["predicted_disease"],
        "is_healthy": diagnosis["is_healthy"],
        "confidence": diagnosis["confidence"],
        "severity": diagnosis["severity"],
        "confidence_warning": diagnosis["confidence_warning"],
        "message": diagnosis.get("message"),
        "recommendation": recommendation,
        "analysis_timestamp": datetime.datetime.now(datetime.timezone.utc)
    }

    # Store analysis record in Firestore if database connected
    if db:
        try:
            db.collection("disease_history").add({
                "user_id": user["uid"],
                "result": result
            })
        except Exception:
            pass

    return result

@router.get("/history", response_model=List[DiseaseDiagnosisResponse])
def get_disease_history(user: dict = Depends(verify_firebase_token)):
    user_id = user["uid"]
    if db:
        docs = db.collection("disease_history").where("user_id", "==", user_id).limit(20).stream()
        history = []
        for d in docs:
            data = d.to_dict().get("result", {})
            if data:
                history.append(data)
        if history:
            return history

    # Default demo history item
    return [
        {
            "crop": "Rice (Paddy)",
            "predicted_disease": "Rice Blast (Magnaporthe oryzae)",
            "is_healthy": False,
            "confidence": 0.94,
            "severity": "High",
            "confidence_warning": False,
            "recommendation": {
                "preventive_actions": ["Maintain optimum water level", "Use certified seeds"],
                "chemical_treatment": "Apply Tricyclazole 75% WP @ 0.6g/liter",
                "organic_treatment": "Spray Pseudomonas fluorescens @ 10g/liter"
            },
            "analysis_timestamp": datetime.datetime.now(datetime.timezone.utc)
        }
    ]
