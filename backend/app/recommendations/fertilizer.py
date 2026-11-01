from typing import Dict, Any

FERTILIZER_GUIDELINES = {
    "Tomato": {
        "Seedling": "Apply bio-fertilizers and organic compost to stimulate initial root establishment.",
        "Vegetative": "Apply NPK (19:19:19) at 5g/plant along with Micronutrient spray to encourage vigorous canopy.",
        "Flowering": "Increase Potassium and Phosphorus (NPK 13:0:45 or Calcium Nitrate) to boost flower retention.",
        "Fruiting": "Apply Potassium Nitrate (13:0:45) and Boron spray to reduce fruit cracking and enhance yield."
    },
    "Potato": {
        "Vegetative": "Top dress with Urea/DAP during earthing up operation.",
        "Flowering": "Sulfate of Potash (SOP) to boost tuber initiation and density."
    },
    "Default": {
        "Vegetative": "Apply balanced Nitrogen-Phosphorus-Potassium (NPK 20:20:20) dosage as per recommended regional doses.",
        "Flowering": "Apply Potassium-rich bio-stimulants to enhance floral setting."
    }
}

def generate_fertilizer_recommendation(crop_type: str, growth_stage: str) -> str:
    crop_guide = FERTILIZER_GUIDELINES.get(crop_type, FERTILIZER_GUIDELINES["Default"])
    advice = crop_guide.get(growth_stage, crop_guide.get("Vegetative", FERTILIZER_GUIDELINES["Default"]["Vegetative"]))
    return advice
