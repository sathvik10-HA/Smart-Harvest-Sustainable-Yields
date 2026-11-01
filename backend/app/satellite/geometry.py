from typing import Dict, Any, List
from app.utils.validators import validate_geojson_polygon

def extract_polygon_coordinates(boundary: Dict[str, Any]) -> List[List[float]]:
    validate_geojson_polygon(boundary)
    coords = boundary.get("coordinates", [])
    if isinstance(coords, list) and len(coords) > 0:
        poly = coords[0]
        if isinstance(poly, list):
            return poly
    return []
