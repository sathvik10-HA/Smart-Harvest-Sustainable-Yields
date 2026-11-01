from app.core.config import settings

def evaluate_prediction_confidence(prediction_label: str, raw_confidence: float) -> tuple[str, float, str, str]:
    """
    Returns (formatted_prediction, confidence, severity, default_recommendation)
    If confidence < threshold, prediction is set to 'Uncertain'.
    """
    threshold = settings.CONFIDENCE_THRESHOLD

    # Clean label format e.g. "Tomato___Early_blight" -> "Early Blight"
    parts = prediction_label.split("___")
    clean_label = parts[1].replace("_", " ").title() if len(parts) > 1 else prediction_label.replace("_", " ").title()

    if raw_confidence < threshold:
        return (
            "Uncertain",
            round(raw_confidence, 2),
            "Unknown",
            "The leaf image could not be classified reliably. Please capture a clearer, well-lit close-up photo of the affected crop leaf."
        )

    is_healthy = "healthy" in clean_label.lower()

    if is_healthy:
        severity = "Healthy"
        advice = "Crop shows healthy vegetation with no prominent disease symptoms detected."
    elif "late" in clean_label.lower() or "rot" in clean_label.lower() or "virus" in clean_label.lower():
        severity = "High"
        advice = f"High severity disease ({clean_label}) detected. Isolate infected plant parts and inspect adjacent foliage immediately."
    else:
        severity = "Moderate"
        advice = f"Moderate symptoms of {clean_label} observed. Consider organic or targeted protective bio-fungicide treatment."

    return (clean_label, round(raw_confidence, 2), severity, advice)
