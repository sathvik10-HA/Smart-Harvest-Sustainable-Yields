from typing import Dict, Any, Tuple
from app.core.exceptions import BadRequestException

MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"]

def validate_image_upload(content_type: str, file_bytes: bytes) -> bool:
    if content_type.lower() not in ALLOWED_MIME_TYPES:
        raise BadRequestException(f"Unsupported image format '{content_type}'. Allowed: JPEG, PNG, WEBP.")

    if len(file_bytes) > MAX_IMAGE_SIZE_BYTES:
        raise BadRequestException(f"Image size exceeds maximum limit of {MAX_IMAGE_SIZE_BYTES // (1024 * 1024)}MB.")

    if len(file_bytes) < 100:
        raise BadRequestException("Invalid or empty image file uploaded.")

    return True

def validate_lat_lng(latitude: float, longitude: float) -> bool:
    if not (-90.0 <= latitude <= 90.0):
        raise BadRequestException(f"Invalid latitude '{latitude}'. Must be between -90.0 and 90.0.")
    if not (-180.0 <= longitude <= 180.0):
        raise BadRequestException(f"Invalid longitude '{longitude}'. Must be between -180.0 and 180.0.")
    return True

def validate_geojson_polygon(boundary: Dict[str, Any]) -> bool:
    if not isinstance(boundary, dict):
        raise BadRequestException("Boundary must be a valid GeoJSON object.")
    if boundary.get("type") != "Polygon":
        raise BadRequestException("Boundary type must be 'Polygon'.")
    coords = boundary.get("coordinates")
    if not isinstance(coords, list) or len(coords) == 0:
        raise BadRequestException("GeoJSON Polygon coordinates must not be empty.")
    return True
