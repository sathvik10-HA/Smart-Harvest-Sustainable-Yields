"""
Sentinel-2 Level-2A local file processor for Smart Harvest.

Reads JP2 bands from an extracted .SAFE directory, computes cloud-masked
NDVI, clips to farm polygons, and generates GeoTIFF / PNG outputs.
"""

from app.satellite.sentinel2.processor import Sentinel2Processor

__all__ = ["Sentinel2Processor"]
