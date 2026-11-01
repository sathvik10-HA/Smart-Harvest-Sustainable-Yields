from typing import Dict, Any, Optional

def generate_disease_advice(disease_result: Optional[Dict[str, Any]]) -> str:
    if not disease_result:
        return "No recent leaf disease detected. Maintain general field sanitation and weekly canopy monitoring."

    prediction = disease_result.get("prediction", "Healthy")
    severity = disease_result.get("severity", "Healthy")

    if prediction in ["Healthy", "Uncertain"]:
        return "Canopy displays healthy spectral signature. Prune yellow lower foliage to ensure proper aeration."

    if "blight" in prediction.lower():
        return f"For {prediction}: Remove affected leaves immediately. Apply Copper Hydroxide or Mancozeb protective bio-fungicide during early morning hours."
    
    if "spot" in prediction.lower() or "mold" in prediction.lower():
        return f"For {prediction}: Reduce overhead watering to keep foliage dry. Apply Azoxystrobin or neem-based antifungal spray."

    return f"Monitor crops closely for {prediction}. Consult a qualified local agronomist if symptoms spread to surrounding crops."
