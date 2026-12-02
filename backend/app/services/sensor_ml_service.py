"""
Sensor ML Service
=================
Loads and applies the machine learning models trained on agricultural sensor data:
1. Random Forest Irrigation Pump Classifier (Supervised)
2. KMeans Field-Condition Clustering (Unsupervised)
3. Isolation Forest Sensor Anomaly Detector (Unsupervised)
"""

import os
from typing import Dict, Any, Optional
import numpy as np
import pandas as pd
import joblib

from app.core.logging import logger

# Base paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODELS_DIR = os.path.join(BASE_DIR, "models")

CLUSTER_PROFILES = {
    0: {"name": "Hot & Dry", "desc": "High temperature, low humidity, dry-moderate soil. Irrigation typically required."},
    1: {"name": "Cool & Dry", "desc": "Moderate-low temperature, low humidity. Monitor moisture trend."},
    2: {"name": "Cool & Humid", "desc": "Mild temperature with high humidity. Low evaporation, watch fungal risks."},
    3: {"name": "Hot & Wet", "desc": "Warm temperature, high humidity, wet soil. Favorable growing conditions."},
    4: {"name": "Hot & Arid Soil", "desc": "High temperature, dry soil conditions. Immediate irrigation priority."},
    5: {"name": "Cool & Saturated", "desc": "Cool weather with saturated soil. Hold irrigation, ensure good drainage."}
}

class SensorMLService:
    def __init__(self):
        self._pump_model = None
        self._cluster_model = None
        self._anomaly_model = None
        self._scaler = None
        self._loaded = False

    def load_models(self) -> bool:
        """Load trained scikit-learn models from models/ directory."""
        if self._loaded:
            return True

        pump_path = os.path.join(MODELS_DIR, "pump_classifier.joblib")
        cluster_path = os.path.join(MODELS_DIR, "cluster_model.joblib")
        anomaly_path = os.path.join(MODELS_DIR, "anomaly_model.joblib")
        scaler_path = os.path.join(MODELS_DIR, "sensor_scaler.joblib")

        try:
            if os.path.exists(pump_path):
                self._pump_model = joblib.load(pump_path)
            if os.path.exists(cluster_path):
                self._cluster_model = joblib.load(cluster_path)
            if os.path.exists(anomaly_path):
                self._anomaly_model = joblib.load(anomaly_path)
            if os.path.exists(scaler_path):
                self._scaler = joblib.load(scaler_path)

            self._loaded = bool(self._pump_model and self._cluster_model and self._scaler)
            if self._loaded:
                logger.info("[SensorMLService] Successfully loaded pump classifier, cluster, and anomaly models.")
            else:
                logger.warning("[SensorMLService] Some ML models were not found in backend/models.")
            return self._loaded
        except Exception as e:
            logger.error(f"[SensorMLService] Failed to load ML models: {e}")
            return False

    def get_status(self) -> Dict[str, Any]:
        """Return model metadata and status."""
        self.load_models()
        return {
            "loaded": self._loaded,
            "models": {
                "pump_classifier": self._pump_model is not None,
                "cluster_model": self._cluster_model is not None,
                "anomaly_detector": self._anomaly_model is not None,
                "sensor_scaler": self._scaler is not None,
            },
            "cluster_count": len(CLUSTER_PROFILES),
            "clusters": CLUSTER_PROFILES
        }

    def predict(self, soil_moisture: float, temperature: float, air_humidity: float) -> Dict[str, Any]:
        """
        Evaluate a single 3-sensor reading.
        
        Parameters
        ----------
        soil_moisture : float
            Raw sensor value or percentage (dataset range: ~314 to ~985; if % is given, scaled to raw)
        temperature : float
            Air / ambient temperature (°C)
        air_humidity : float
            Relative air humidity (%)
        """
        self.load_models()

        # If moisture given as percentage (0-100), map to dataset raw domain (314-985)
        raw_moisture = soil_moisture
        if soil_moisture <= 100.0:
            raw_moisture = 314.0 + (soil_moisture / 100.0) * (985.0 - 314.0)

        df_input = pd.DataFrame([{
            "Soil Moisture": raw_moisture,
            "Temperature": temperature,
            "Air Humidity": air_humidity
        }])

        features = ["Soil Moisture", "Temperature", "Air Humidity"]
        result: Dict[str, Any] = {
            "input": {
                "soil_moisture_raw": round(raw_moisture, 1),
                "temperature_c": round(temperature, 1),
                "air_humidity_pct": round(air_humidity, 1)
            }
        }

        # 1. Irrigation Pump Classification (Random Forest)
        if self._pump_model is not None:
            pump_pred = int(self._pump_model.predict(df_input[features])[0])
            probs = self._pump_model.predict_proba(df_input[features])[0]
            prob_on = float(probs[1]) if len(probs) > 1 else float(pump_pred)

            result["pump"] = {
                "action": "ON" if pump_pred == 1 else "OFF",
                "code": pump_pred,
                "confidence_pct": round((prob_on if pump_pred == 1 else (1.0 - prob_on)) * 100, 1),
                "probability_on": round(prob_on, 3),
                "recommendation": "💧 Activate irrigation pump to replenish soil moisture." if pump_pred == 1 
                                  else "🔴 Hold irrigation. Soil moisture is adequate."
            }
        else:
            # Fallback deterministic rule
            need_water = raw_moisture < 650.0
            result["pump"] = {
                "action": "ON" if need_water else "OFF",
                "code": 1 if need_water else 0,
                "confidence_pct": 95.0,
                "probability_on": 0.95 if need_water else 0.05,
                "recommendation": "💧 Activate irrigation pump (heuristic fallback)." if need_water else "🔴 Hold irrigation (heuristic fallback)."
            }

        # 2. Condition Clustering (KMeans)
        if self._cluster_model is not None and self._scaler is not None:
            scaled_vals = self._scaler.transform(df_input[features].values)
            cluster_id = int(self._cluster_model.predict(scaled_vals)[0])
            profile = CLUSTER_PROFILES.get(cluster_id, {"name": f"Group {cluster_id}", "desc": "Field condition category"})
            result["cluster"] = {
                "id": cluster_id,
                "name": profile["name"],
                "description": profile["desc"]
            }
        else:
            result["cluster"] = {"id": 0, "name": "Standard Condition", "description": "Unsupervised cluster model not loaded."}

        # 3. Anomaly Detection (Isolation Forest)
        if self._anomaly_model is not None and self._scaler is not None:
            scaled_vals = self._scaler.transform(df_input[features].values)
            anomaly_flag = int(self._anomaly_model.predict(scaled_vals)[0]) # -1 = anomaly, 1 = normal
            is_anomaly = (anomaly_flag == -1)
            result["anomaly"] = {
                "is_anomaly": is_anomaly,
                "status": "⚠️ Faulty or unusual sensor reading" if is_anomaly else "✅ Normal reading",
                "severity": "warning" if is_anomaly else "nominal"
            }
        else:
            result["anomaly"] = {
                "is_anomaly": False,
                "status": "✅ Normal (baseline)",
                "severity": "nominal"
            }

        return result


sensor_ml_service = SensorMLService()

