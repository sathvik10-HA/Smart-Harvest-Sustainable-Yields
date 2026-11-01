import numpy as np
from app.utils.image_utils import preprocess_leaf_image

class ImagePreprocessor:
    def __init__(self, target_size: int = 224):
        self.target_size = target_size

    def prepare(self, image_bytes: bytes) -> np.ndarray:
        return preprocess_leaf_image(image_bytes, target_size=self.target_size)


image_preprocessor = ImagePreprocessor()
