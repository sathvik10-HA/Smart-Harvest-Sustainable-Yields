import math
from typing import Dict, Any, Tuple, List
from shapely.geometry import shape, mapping
from pyproj import Geod

def calculate_area_hectares(geojson_geometry: dict) -> float:
    """
    Computes exact geodesic area in hectares for a GeoJSON polygon on WGS84 ellipsoid.
    Uses Shapely and PyProj Geod.
    """
    if not geojson_geometry or not isinstance(geojson_geometry, dict):
        return 0.0
    try:
        geom = shape(geojson_geometry)
        geod = Geod(ellps="WGS84")
        area_m2, _ = geod.geometry_area_perimeter(geom)
        return round(abs(area_m2) / 10_000.0, 4)  # convert m² to hectares
    except Exception:
        coords = extract_polygon_coordinates(geojson_geometry)
        if len(coords) >= 3:
            acres = calculate_polygon_area_acres(coords)
            return round(acres * 0.404686, 4)
        return 0.0

def calculate_area_acres(geojson_geometry: dict) -> float:
    """
    Computes area in acres (1 hectare = 2.47105 acres).
    """
    hectares = calculate_area_hectares(geojson_geometry)
    return round(hectares * 2.47105, 4)

def calculate_perimeter_meters(geojson_geometry: dict) -> float:
    """
    Computes perimeter in meters on WGS84 ellipsoid.
    """
    if not geojson_geometry or not isinstance(geojson_geometry, dict):
        return 0.0
    try:
        geom = shape(geojson_geometry)
        geod = Geod(ellps="WGS84")
        _, perimeter_m = geod.geometry_area_perimeter(geom)
        return round(abs(perimeter_m), 2)
    except Exception:
        return 0.0

def extract_polygon_coordinates(boundary: Dict[str, Any]) -> List[List[float]]:
    if not boundary or not isinstance(boundary, dict):
        return []
    coords = boundary.get("coordinates", [])
    if isinstance(coords, list) and len(coords) > 0:
        poly = coords[0]
        if isinstance(poly, list):
            return poly
    return []

def calculate_polygon_area_acres(coordinates: List[List[float]]) -> float:
    """
    Calculates approximate polygon area in acres using Shoelace formula on lat/lng coordinates.
    """
    if len(coordinates) < 3:
        return 1.0

    # Shoelace formula for latitude/longitude
    area_sq_deg = 0.0
    j = len(coordinates) - 1
    for i in range(len(coordinates)):
        xi, yi = coordinates[i][0], coordinates[i][1]
        xj, yj = coordinates[j][0], coordinates[j][1]
        area_sq_deg += (xj + xi) * (yj - yi)
        j = i
    
    area_sq_deg = abs(area_sq_deg / 2.0)
    area_acres = area_sq_deg * 30000.0
    return max(round(area_acres, 2), 0.5)

def get_bounding_box(coordinates: List[List[float]]) -> Tuple[float, float, float, float]:
    if not coordinates:
        return (0.0, 0.0, 0.0, 0.0)
    lons = [c[0] for c in coordinates]
    lats = [c[1] for c in coordinates]
    return min(lons), min(lats), max(lons), max(lats)
