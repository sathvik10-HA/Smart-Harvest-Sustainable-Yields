import uuid
from typing import Dict, Any
from app.ml.model_loader import get_model_wrapper
from app.ml.image_preprocessor import image_preprocessor
from app.ml.confidence import evaluate_prediction_confidence
from app.core.logging import logger

class DiseasePredictor:
    def __init__(self):
        self.model_wrapper = get_model_wrapper()

    def predict_disease(self, image_bytes: bytes, crop_type: str = "Tomato") -> Dict[str, Any]:
        """
        Full prediction pipeline:
        Image -> Preprocessing -> Model Inference -> Confidence Thresholding -> Formatted Dict
        """
        # Preprocess image
        processed_tensor = image_preprocessor.prepare(image_bytes)

        # Run model inference
        raw_label, raw_confidence = self.model_wrapper.predict(processed_tensor, crop_type=crop_type)

        # Confidence & Severity evaluation
        prediction, confidence, severity, recommendation = evaluate_prediction_confidence(raw_label, raw_confidence)

        return {
            "crop": crop_type,
            "prediction": prediction,
            "confidence": confidence,
            "severity": severity,
            "recommendation": recommendation,
            "rawLabel": raw_label
        }


disease_predictor = DiseasePredictor()
