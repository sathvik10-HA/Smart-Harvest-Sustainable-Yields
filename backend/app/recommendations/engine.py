import datetime

class RecommendationEngine:
    """
    Smart Farm Recommendation Engine.
    Converts weather, crop growth stage, disease detection, and satellite NDVI data
    into actionable decision-support guidance for farmers.
    """

    def generate_recommendations(
        self,
        crop_type: str,
        growth_stage: str,
        weather: dict,
        ndvi_stats: dict,
        recent_disease: dict = None
    ) -> dict:
        
        irrigation_advice = []
        fertilizer_advice = []
        pest_advice = []
        general_advice = []

        temp = weather.get("temperature", 28.0)
        humidity = weather.get("humidity", 70.0)
        rainfall = weather.get("rainfall", 0.0)
        mean_ndvi = ndvi_stats.get("mean_ndvi", 0.7)

        # 1. Irrigation Rules
        if rainfall > 5.0 or "Rain" in weather.get("condition", ""):
            irrigation_advice.append({
                "category": "irrigation",
                "title": "Rainfall Expected - Hold Irrigation",
                "message": "Rain is expected or active today. Hold scheduled drip irrigation for 24-48 hours to avoid root drowning.",
                "priority": "high",
                "icon": "💧",
                "action_label": "Pause Drip Valve"
            })
        elif temp > 35.0:
            irrigation_advice.append({
                "category": "irrigation",
                "title": "High Heat Evapotranspiration Alert",
                "message": "Temperature is above 35°C. Increase early morning drip irrigation cycle by 20% to prevent crop wilting.",
                "priority": "high",
                "icon": "💧",
                "action_label": "Increase Flow"
            })
        else:
            irrigation_advice.append({
                "category": "irrigation",
                "title": "Optimal Soil Moisture Maintenance",
                "message": "Standard soil moisture detected. Maintain normal drip cycle of 2.5 hours per day.",
                "priority": "medium",
                "icon": "💧"
            })

        # 2. Fertilizer & Nutrition Rules
        if "Vegetative" in growth_stage or "Tillering" in growth_stage:
            fertilizer_advice.append({
                "category": "fertilizer",
                "title": "Nitrogen Top-Dressing Stage",
                "message": f"{crop_type} is in {growth_stage} phase. Apply Nitrogen (Urea @ 25 kg/acre) along with organic neem cake.",
                "priority": "high",
                "icon": "🧪",
                "action_label": "Apply Urea"
            })
        elif "Flowering" in growth_stage or "Fruiting" in growth_stage:
            fertilizer_advice.append({
                "category": "fertilizer",
                "title": "Potassium & Phosphorus Boost",
                "message": f"During {growth_stage}, spray 0-0-50 (SOP) @ 5g/liter to promote robust grain/fruit development.",
                "priority": "high",
                "icon": "🧪",
                "action_label": "Foliar Spray"
            })

        # 3. Pest & Disease Rules
        if humidity > 75.0:
            pest_advice.append({
                "category": "pest",
                "title": "High Humidity Fungal Risk",
                "message": "Relative humidity exceeds 75%. Inspect leaf undersides for powdery mildew or leaf spot symptoms.",
                "priority": "medium",
                "icon": "🛡️",
                "action_label": "Inspect Foliage"
            })

        if recent_disease and not recent_disease.get("is_healthy", True):
            pest_advice.append({
                "category": "pest",
                "title": f"Recent Disease Alert: {recent_disease.get('predicted_disease')}",
                "message": f"Follow recommended bio-spray: {recent_disease.get('recommendation', {}).get('organic_treatment', 'Apply bio-fungicide')}",
                "priority": "high",
                "icon": "🐛",
                "action_label": "Apply Bio-Spray"
            })

        # 4. NDVI Canopy Advice
        if mean_ndvi < 0.5:
            general_advice.append({
                "category": "general",
                "title": "Reduced Vegetation Health (NDVI < 0.5)",
                "message": "Satellite NDVI indicates reduced canopy vigor in localized field blocks. Inspect soil moisture and root zones.",
                "priority": "high",
                "icon": "🛰️"
            })
        else:
            general_advice.append({
                "category": "general",
                "title": "Healthy Crop Canopy Vigor",
                "message": f"Sentinel-2 NDVI telemetry shows overall healthy vegetative vigor ({mean_ndvi * 100:.0f}% healthy).",
                "priority": "low",
                "icon": "🌿"
            })

        return {
            "farm_id": "farm_01",
            "crop_type": crop_type,
            "growth_stage": growth_stage,
            "irrigation_advice": irrigation_advice,
            "fertilizer_advice": fertilizer_advice,
            "pest_advice": pest_advice,
            "general_advice": general_advice,
            "overall_health_status": "Good" if mean_ndvi >= 0.6 else "Needs Attention",
            "risk_level": 20 if mean_ndvi >= 0.6 else 55,
            "generated_at": datetime.datetime.now(datetime.timezone.utc)
        }

recommendation_engine = RecommendationEngine()