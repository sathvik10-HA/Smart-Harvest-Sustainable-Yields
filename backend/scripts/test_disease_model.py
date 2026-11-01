import os
import sys
import numpy as np
from PIL import Image
import io

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.ml.disease_detector import disease_classifier, DISEASE_KNOWLEDGE_BASE

def run_test():
    print("==================================================")
    print("Testing Plant Disease Classification Data & Model")
    print("Model: linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification")
    print(f"Total Dataset Classes Registered: {len(DISEASE_KNOWLEDGE_BASE)}")
    print("==================================================")

    # 1. Create a dummy synthetic green plant leaf image (224x224 RGB)
    synthetic_leaf = np.zeros((224, 224, 3), dtype=np.uint8)
    # Fill green background representing leaf foliage
    synthetic_leaf[:, :, 1] = 160  # Green channel
    synthetic_leaf[:, :, 0] = 40   # Red channel
    synthetic_leaf[:, :, 2] = 30   # Blue channel
    
    # Add subtle leaf spots (brown/yellow patches for disease testing)
    synthetic_leaf[80:140, 80:140, 0] = 180  # High red
    synthetic_leaf[80:140, 80:140, 1] = 130  # Medium green

    # Convert PIL Image to PNG bytes
    pil_img = Image.fromarray(synthetic_leaf)
    img_byte_arr = io.BytesIO()
    pil_img.save(img_byte_arr, format='PNG')
    image_bytes = img_byte_arr.getvalue()

    # 2. Run prediction using HuggingFace classifier
    print("\nRunning Inference on synthetic leaf sample...")
    result = disease_classifier.predict(image_bytes)

    # Derive confidence_warning from confidence threshold
    confidence = result.get('confidence', 0)
    confidence_warning = confidence < 0.60

    print("\n--- Diagnostic Results ---")
    print(f"Crop Name:          {result.get('crop')}")
    print(f"Predicted Disease:  {result.get('disease')}")
    print(f"Disease Name:       {result.get('disease_name')}")
    print(f"Scientific Name:    {result.get('scientific_name')}")
    print(f"Is Healthy:         {result.get('is_healthy')}")
    print(f"Confidence Score:   {confidence} ({confidence * 100:.1f}%)")
    print(f"Severity:           {result.get('severity')}")
    print(f"Confidence Warning: {confidence_warning}")
    print(f"Status Message:     {result.get('message')}")
    print("\n--- Treatment Plan ---")
    print(f"Organic Treatment:  {result.get('organic_treatment')}")
    print(f"Chemical Treatment: {result.get('chemical_treatment')}")
    print("Preventive Actions:")
    for action in result.get("preventive_actions", []):
        print(f"  - {action}")

    # 3. Show top predictions if available
    top_preds = result.get("top_predictions", [])
    if top_preds:
        print("\n--- Top Predictions ---")
        for i, pred in enumerate(top_preds, 1):
            print(f"  {i}. {pred.get('class', 'Unknown')} — {pred.get('probability', 0) * 100:.1f}%")
    
    print("\n[SUCCESS] Plant disease classification pipeline test finished successfully!")

if __name__ == "__main__":
    run_test()
