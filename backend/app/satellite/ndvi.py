import numpy as np
from typing import Dict, Any

def compute_ndvi_from_bands(nir_band: np.ndarray, red_band: np.ndarray) -> np.ndarray:
    """
    Computes Normalized Difference Vegetation Index (NDVI).
    NDVI = (NIR - Red) / (NIR + Red)
    """
    denominator = nir_band + red_band
    # Prevent division by zero
    denominator[denominator == 0] = 1e-5
    ndvi = (nir_band - red_band) / denominator
    return np.clip(ndvi, -1.0, 1.0)

def classify_vegetation_status(mean_ndvi: float) -> str:
    if mean_ndvi >= 0.65:
        return "Healthy"
    elif mean_ndvi >= 0.45:
        return "Moderate"
    elif mean_ndvi >= 0.25:
        return "Stressed"
    else:
        return "Severe Stress / Bare Soil"
