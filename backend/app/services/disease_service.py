import uuid
import datetime
from typing import Dict, Any, Optional, List
from app.utils.validators import validate_image_upload
from app.ml.disease_detector import disease_classifier
from app.database.storage import upload_disease_image
from app.database.repositories.analysis_repository import analysis_repo
from app.core.logging import logger

class DiseaseService:
    async def analyze_crop_disease(
        self,
        user_id: Optional[str],
        file_bytes: bytes,
        filename: str,
        content_type: str,
        crop_type: Optional[str] = None,
        farm_id: Optional[str] = None,
        crop_id: Optional[str] = None
    ) -> Dict[str, Any]:
        
        # 1. Validate image format and bytes
        validate_image_upload(content_type, file_bytes)

        # 2. Run Deep Learning AI Vision Model Inference
        result = disease_classifier.predict(file_bytes, crop_hint=crop_type)

        analysis_id = f"disease_{uuid.uuid4().hex[:10]}"
        
        # 3. Upload image to Storage if storage available, otherwise save locally or data URI
        image_url = ""
        effective_user = user_id or "anonymous_farmer"
        target_farm = farm_id or "default_farm"
        try:
            image_url = await upload_disease_image(effective_user, target_farm, analysis_id, file_bytes, filename)
        except Exception as e:
            logger.warning(f"Cloud storage upload skipped: {e}")

        # 4. Construct unified record
        record = {
            "analysisId": analysis_id,
            "userId": user_id,
            "farmId": farm_id,
            "cropId": crop_id,
            "crop": result.get("crop", crop_type or "Crop"),
            "disease": result.get("disease", "Unknown"),
            "disease_name": result.get("disease_name", result.get("disease")),
            "prediction": result.get("prediction", result.get("disease")),
            "scientific_name": result.get("scientific_name", ""),
            "is_healthy": result.get("is_healthy", False),
            "confidence": result.get("confidence", 0.90),
            "confidence_pct": result.get("confidence_pct", 90.0),
            "severity": result.get("severity", "Moderate"),
            "symptoms": result.get("symptoms", ""),
            "organic_treatment": result.get("organic_treatment", ""),
            "chemical_treatment": result.get("chemical_treatment", ""),
            "recommendation": result.get("recommendation", {}),
            "recommendations": result.get("recommendations", {}),
            "preventive_actions": result.get("preventive_actions", []),
            "top_predictions": result.get("top_predictions", []),
            "imageUrl": image_url,
            "message": result.get("message", "Analysis completed."),
            "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat()
        }

        # 5. Store in Firestore if user is authenticated
        if user_id:
            try:
                await analysis_repo.save_disease_analysis(user_id, record)
            except Exception as e:
                logger.warning(f"Firestore history save skipped: {e}")

        return record

    async def get_disease_history(self, user_id: str, farm_id: Optional[str] = None) -> List[Dict[str, Any]]:
        return await analysis_repo.get_user_disease_history(user_id, farm_id)


disease_service = DiseaseService()
