import io
import numpy as np
from PIL import Image
try:
    import cv2
except ImportError:
    cv2 = None

from app.core.config import settings
from app.core.exceptions import BadRequestException
from app.core.logging import logger

def preprocess_leaf_image(file_bytes: bytes, target_size: int = 224) -> np.ndarray:
    """
    Decodes, strips EXIF metadata, converts to RGB, resizes to target_size x target_size,
    and normalizes pixel values to [0, 1]. Returns shape (1, target_size, target_size, 3).
    """
    try:
        # Load image via Pillow to safely strip EXIF metadata
        pil_img = Image.open(io.BytesIO(file_bytes))
        pil_img = pil_img.convert("RGB")
        
        # Convert to numpy array
        img_np = np.array(pil_img)

        # OpenCV processing if available
        if cv2 is not None:
            img_resized = cv2.resize(img_np, (target_size, target_size), interpolation=cv2.INTER_AREA)
        else:
            img_resized_pil = pil_img.resize((target_size, target_size), Image.Resampling.LANCZOS)
            img_resized = np.array(img_resized_pil)

        # Normalize pixel values to range [0.0, 1.0]
        normalized = img_resized.astype(np.float32) / 255.0

        # Add batch dimension -> (1, 224, 224, 3)
        batch_tensor = np.expand_dims(normalized, axis=0)
        return batch_tensor
    except Exception as e:
        logger.error(f"Error during image preprocessing: {e}")
        raise BadRequestException(f"Could not process crop image: {str(e)}")
