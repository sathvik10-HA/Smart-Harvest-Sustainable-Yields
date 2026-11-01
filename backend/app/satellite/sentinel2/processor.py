"""
Sentinel-2 Level-2A Processor — Core Engine.

Reads Sentinel-2 L2A JP2 bands from a .SAFE directory structure,
applies BOA reflectance scaling, computes NDVI, masks clouds using
the Scene Classification Layer (SCL), optionally clips to a farm
polygon, and writes GeoTIFF + PNG outputs with statistics.

Key design decisions:
  - BOA scaling uses the L2A metadata values (offset=-1000, quant=10000)
  - SCL is resampled from 20m to 10m via nearest-neighbour
  - Cloud mask excludes SCL classes: 0,1,2,3,8,9,10,11
  - NoData is propagated as NaN throughout the pipeline
"""

import os
import glob
import time
import uuid
import logging
import datetime
from pathlib import Path
from typing import Dict, Any, Optional, Tuple, List

import numpy as np

logger = logging.getLogger("smart_harvest.sentinel2")

# ── Sentinel-2 L2A BOA scaling constants ────────────────────────────────
BOA_QUANTIFICATION_VALUE = 10000
BOA_ADD_OFFSET = -1000

# SCL classes considered invalid for vegetation analysis
SCL_INVALID_CLASSES = {
    0,   # No Data
    1,   # Saturated or Defective
    2,   # Dark Area Pixels (topographic shadow)
    3,   # Cloud Shadow
    8,   # Cloud Medium Probability
    9,   # Cloud High Probability
    10,  # Thin Cirrus
    11,  # Snow / Ice
}


class Sentinel2ProcessorError(Exception):
    """Raised when Sentinel-2 processing encounters a fatal error."""
    pass


class Sentinel2Processor:
    """
    End-to-end Sentinel-2 Level-2A processor.

    Typical usage::

        processor = Sentinel2Processor()
        result = processor.process(
            safe_dir="path/to/S2B_MSIL2A_...SAFE",
            polygon={"type": "Polygon", "coordinates": [[[lon, lat], ...]]},
            field_id="farm_42",
            output_dir="output/"
        )
    """

    # ── Band Discovery ──────────────────────────────────────────────────

    @staticmethod
    def find_band_files(safe_dir: str) -> Dict[str, str]:
        """
        Locate B04 (Red 10m), B08 (NIR 10m), and SCL (20m) JP2 files
        inside a Sentinel-2 L2A .SAFE directory.

        The standard path structure is:
            GRANULE/<tile>/IMG_DATA/R10m/*_B04_10m.jp2
            GRANULE/<tile>/IMG_DATA/R10m/*_B08_10m.jp2
            GRANULE/<tile>/IMG_DATA/R20m/*_SCL_20m.jp2

        Returns a dict with keys 'B04', 'B08', 'SCL' → absolute file paths.
        Raises Sentinel2ProcessorError if any band is missing.
        """
        safe_dir = str(safe_dir)
        if not os.path.isdir(safe_dir):
            raise Sentinel2ProcessorError(
                f"SAFE directory not found: {safe_dir}"
            )

        patterns = {
            "B04": os.path.join(safe_dir, "GRANULE", "*", "IMG_DATA", "R10m", "*_B04_10m.jp2"),
            "B08": os.path.join(safe_dir, "GRANULE", "*", "IMG_DATA", "R10m", "*_B08_10m.jp2"),
            "SCL": os.path.join(safe_dir, "GRANULE", "*", "IMG_DATA", "R20m", "*_SCL_20m.jp2"),
        }

        found: Dict[str, str] = {}
        missing: List[str] = []

        for band_name, pattern in patterns.items():
            matches = glob.glob(pattern)
            if matches:
                found[band_name] = matches[0]
                logger.info(f"Found {band_name}: {matches[0]}")
            else:
                missing.append(band_name)

        if missing:
            raise Sentinel2ProcessorError(
                f"Missing Sentinel-2 band files: {', '.join(missing)}. "
                f"Searched in: {safe_dir}"
            )

        return found

    # ── Raster I/O ──────────────────────────────────────────────────────

    @staticmethod
    def read_band(path: str) -> Tuple[np.ndarray, Any, Any, Optional[float]]:
        """
        Read a single-band JP2 raster file.

        Returns (data_2d, transform, crs, nodata_value).
        Requires rasterio — imported lazily so the module can be introspected
        without the heavy dependency installed.
        """
        import rasterio

        with rasterio.open(path) as src:
            data = src.read(1).astype(np.float64)
            return data, src.transform, src.crs, src.nodata

    @staticmethod
    def apply_boa_scaling(dn_array: np.ndarray) -> np.ndarray:
        """
        Convert raw DN values to Bottom-of-Atmosphere reflectance.

        Formula: reflectance = (DN + BOA_ADD_OFFSET) / BOA_QUANTIFICATION_VALUE
        Result is clipped to [0.0, 1.0]. Pixels with DN == 0 (nodata) → NaN.
        """
        result = np.where(
            dn_array == 0,
            np.nan,
            (dn_array + BOA_ADD_OFFSET) / BOA_QUANTIFICATION_VALUE
        )
        # Clamp valid reflectance to physical range
        result = np.where(np.isnan(result), np.nan, np.clip(result, 0.0, 1.0))
        return result

    # ── NDVI Computation ────────────────────────────────────────────────

    @staticmethod
    def compute_ndvi(red: np.ndarray, nir: np.ndarray) -> np.ndarray:
        """
        Compute Normalized Difference Vegetation Index.

        NDVI = (NIR - RED) / (NIR + RED)

        Where both bands are NaN or denominator is 0, result is NaN.
        Output is clipped to [-1.0, 1.0].
        """
        denominator = nir + red
        # Suppress numpy warnings for 0/0
        with np.errstate(divide="ignore", invalid="ignore"):
            ndvi = np.where(
                (denominator == 0) | np.isnan(denominator),
                np.nan,
                (nir - red) / denominator
            )
        return np.clip(ndvi, -1.0, 1.0)

    # ── SCL Cloud Masking ───────────────────────────────────────────────

    @staticmethod
    def load_and_resample_scl(
        scl_path: str,
        target_shape: Tuple[int, int],
        target_transform: Any,
        target_crs: Any,
    ) -> np.ndarray:
        """
        Load the 20m SCL band and resample it to the 10m target grid.

        Uses nearest-neighbour resampling (appropriate for a classification
        layer). Returns a 2D integer array with the same shape as the target.
        """
        import rasterio
        from rasterio.warp import reproject, Resampling

        with rasterio.open(scl_path) as src:
            scl_data = src.read(1)
            scl_transform = src.transform
            scl_crs = src.crs

        # Allocate target array
        dst_scl = np.zeros(target_shape, dtype=np.uint8)

        reproject(
            source=scl_data,
            destination=dst_scl,
            src_transform=scl_transform,
            src_crs=scl_crs,
            dst_transform=target_transform,
            dst_crs=target_crs,
            resampling=Resampling.nearest,
        )

        return dst_scl

    @staticmethod
    def build_cloud_mask(scl_array: np.ndarray) -> np.ndarray:
        """
        Build a boolean mask from the SCL layer.

        Returns True for pixels that are VALID (clear land / vegetation).
        Returns False for cloud, shadow, snow, nodata, and other invalid classes.
        """
        valid_mask = np.ones(scl_array.shape, dtype=bool)
        for cls_val in SCL_INVALID_CLASSES:
            valid_mask &= (scl_array != cls_val)
        return valid_mask

    # ── Polygon Clipping ────────────────────────────────────────────────

    @staticmethod
    def clip_to_polygon(
        raster: np.ndarray,
        transform: Any,
        crs: Any,
        geojson_polygon: Dict[str, Any],
        polygon_crs: str = "EPSG:4326",
    ) -> Tuple[np.ndarray, Any]:
        """
        Clip a 2D raster array to a GeoJSON Polygon geometry.

        By default the polygon CRS is assumed to be EPSG:4326 (WGS84 lat/lon).
        If ``polygon_crs`` matches the raster CRS, no reprojection is done.
        If the raster is in a different CRS, the polygon is reprojected first.

        Returns (clipped_2d_array, new_transform).
        """
        import rasterio
        from rasterio.mask import mask as rasterio_mask
        import rasterio.io
        from pyproj import CRS as ProjCRS

        # Normalise geometry to a proper GeoJSON geometry dict
        geometry = geojson_polygon
        if geometry.get("type") == "Feature":
            geometry = geometry["geometry"]

        # Determine if reprojection is needed
        raster_crs = ProjCRS(crs)
        poly_crs = ProjCRS(polygon_crs)

        if not raster_crs.equals(poly_crs):
            from shapely.geometry import shape as shapely_shape, mapping
            from shapely.ops import transform as shapely_transform
            from pyproj import Transformer

            transformer = Transformer.from_crs(
                poly_crs, raster_crs, always_xy=True
            )
            poly = shapely_shape(geometry)
            poly_proj = shapely_transform(transformer.transform, poly)
            geometry = mapping(poly_proj)

        # Create an in-memory rasterio dataset from the numpy array
        height, width = raster.shape
        memfile = rasterio.io.MemoryFile()
        dataset = memfile.open(
            driver="GTiff",
            height=height,
            width=width,
            count=1,
            dtype=raster.dtype,
            crs=crs,
            transform=transform,
            nodata=np.nan,
        )
        dataset.write(raster, 1)

        try:
            clipped, clipped_transform = rasterio_mask(
                dataset, [geometry], crop=True, nodata=np.nan
            )
        except ValueError as e:
            dataset.close()
            memfile.close()
            raise Sentinel2ProcessorError(
                f"Polygon does not overlap the raster extent. "
                f"Ensure the polygon coordinates are within the Sentinel-2 tile bounds. "
                f"Original error: {e}"
            )

        dataset.close()
        memfile.close()

        return clipped[0], clipped_transform

    # ── Lat/Lon → Polygon Helper ────────────────────────────────────────

    @staticmethod
    def point_to_polygon(lat: float, lon: float, buffer_m: float = 500.0) -> Dict[str, Any]:
        """
        Convert a lat/lon point to a square GeoJSON polygon with the
        given buffer (in metres) around it.
        """
        # Rough degree conversion at given latitude
        m_per_deg_lat = 111_320.0
        m_per_deg_lon = 111_320.0 * np.cos(np.radians(lat))

        d_lat = buffer_m / m_per_deg_lat
        d_lon = buffer_m / m_per_deg_lon

        return {
            "type": "Polygon",
            "coordinates": [[
                [lon - d_lon, lat - d_lat],
                [lon + d_lon, lat - d_lat],
                [lon + d_lon, lat + d_lat],
                [lon - d_lon, lat + d_lat],
                [lon - d_lon, lat - d_lat],
            ]]
        }

    # ── Output Writers ──────────────────────────────────────────────────

    @staticmethod
    def write_geotiff(
        ndvi: np.ndarray,
        transform: Any,
        crs: Any,
        output_path: str,
    ) -> str:
        """Write NDVI array to a single-band GeoTIFF with LZW compression."""
        import rasterio

        os.makedirs(os.path.dirname(output_path), exist_ok=True)

        height, width = ndvi.shape
        with rasterio.open(
            output_path,
            "w",
            driver="GTiff",
            height=height,
            width=width,
            count=1,
            dtype="float32",
            crs=crs,
            transform=transform,
            nodata=np.nan,
            compress="lzw",
        ) as dst:
            dst.write(ndvi.astype(np.float32), 1)
            dst.update_tags(
                NDVI_FORMULA="(B08-B04)/(B08+B04)",
                BOA_OFFSET=str(BOA_ADD_OFFSET),
                BOA_QUANT=str(BOA_QUANTIFICATION_VALUE),
                PROCESSOR="SmartHarvest-Sentinel2Processor",
            )

        logger.info(f"GeoTIFF written: {output_path}")
        return output_path

    @staticmethod
    def write_png_preview(
        ndvi: np.ndarray,
        output_path: str,
    ) -> str:
        """
        Generate a colour-mapped PNG preview of the NDVI array.

        Uses a diverging RdYlGn colour ramp from -1 to 1, with
        NaN pixels rendered as transparent.
        """
        import matplotlib
        matplotlib.use("Agg")  # Non-interactive backend
        import matplotlib.pyplot as plt
        import matplotlib.colors as mcolors

        os.makedirs(os.path.dirname(output_path), exist_ok=True)

        fig, ax = plt.subplots(1, 1, figsize=(10, 10), dpi=150)

        # Custom NDVI colour ramp
        cmap = plt.cm.RdYlGn.copy()
        cmap.set_bad(color="black", alpha=0)

        masked = np.ma.masked_invalid(ndvi)
        im = ax.imshow(masked, cmap=cmap, vmin=-0.2, vmax=1.0, interpolation="nearest")

        ax.set_axis_off()
        cbar = fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04, label="NDVI")

        fig.savefig(output_path, bbox_inches="tight", pad_inches=0.1, transparent=True)
        plt.close(fig)

        logger.info(f"PNG preview written: {output_path}")
        return output_path

    # ── Statistics ──────────────────────────────────────────────────────

    @staticmethod
    def compute_statistics(ndvi: np.ndarray) -> Dict[str, Any]:
        """Compute summary statistics over valid (non-NaN) NDVI pixels."""
        valid = ndvi[~np.isnan(ndvi)]
        total_pixels = int(ndvi.size)
        valid_pixels = int(valid.size)

        if valid_pixels == 0:
            return {
                "mean_ndvi": None,
                "min_ndvi": None,
                "max_ndvi": None,
                "std_ndvi": None,
                "median_ndvi": None,
                "valid_pixel_count": 0,
                "total_pixel_count": total_pixels,
                "valid_pixel_percentage": 0.0,
            }

        return {
            "mean_ndvi": round(float(np.nanmean(valid)), 6),
            "min_ndvi": round(float(np.nanmin(valid)), 6),
            "max_ndvi": round(float(np.nanmax(valid)), 6),
            "std_ndvi": round(float(np.nanstd(valid)), 6),
            "median_ndvi": round(float(np.nanmedian(valid)), 6),
            "valid_pixel_count": valid_pixels,
            "total_pixel_count": total_pixels,
            "valid_pixel_percentage": round(valid_pixels / total_pixels * 100, 2),
        }

    # ── Main Pipeline ───────────────────────────────────────────────────

    def process(
        self,
        safe_dir: str,
        polygon: Optional[Dict[str, Any]] = None,
        field_id: Optional[str] = None,
        output_dir: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Run the full Sentinel-2 NDVI processing pipeline.

        Steps:
            1. Find B04, B08, SCL band files in the SAFE directory.
            2. Read bands via Rasterio.
            3. Apply BOA reflectance scaling.
            4. Compute NDVI.
            5. Load SCL, resample to 10m, build cloud mask.
            6. Apply cloud mask to NDVI (invalid → NaN).
            7. Optionally clip to polygon.
            8. Write GeoTIFF and PNG.
            9. Compute and return statistics.

        Args:
            safe_dir:   Path to the extracted .SAFE directory.
            polygon:    Optional GeoJSON Polygon for clipping.
            field_id:   Identifier for this processing run.
            output_dir: Directory for output files.

        Returns:
            Dict with keys: field_id, stats, ndvi_geotiff_path,
            ndvi_preview_path, crs, bounds, processing_time_sec.
        """
        t_start = time.time()

        if field_id is None:
            field_id = f"field_{uuid.uuid4().hex[:8]}"

        if output_dir is None:
            output_dir = os.path.join(
                os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
                "static", "sentinel_output"
            )

        logger.info(f"[Sentinel2] Processing field={field_id}, safe_dir={safe_dir}")

        # 1. Find bands
        bands = self.find_band_files(safe_dir)

        # 2. Read bands
        logger.info("[Sentinel2] Reading B04 (Red 10m)...")
        red_dn, transform, crs, _ = self.read_band(bands["B04"])

        logger.info("[Sentinel2] Reading B08 (NIR 10m)...")
        nir_dn, _, _, _ = self.read_band(bands["B08"])

        # 3. Apply BOA scaling
        logger.info("[Sentinel2] Applying BOA reflectance scaling...")
        red = self.apply_boa_scaling(red_dn)
        nir = self.apply_boa_scaling(nir_dn)

        # 4. Compute NDVI
        logger.info("[Sentinel2] Computing NDVI...")
        ndvi = self.compute_ndvi(red, nir)

        # 5. Load SCL and build cloud mask
        logger.info("[Sentinel2] Loading SCL and resampling 20m → 10m...")
        scl = self.load_and_resample_scl(
            bands["SCL"], ndvi.shape, transform, crs
        )

        logger.info("[Sentinel2] Building cloud mask...")
        valid_mask = self.build_cloud_mask(scl)

        # 6. Apply cloud mask
        ndvi = np.where(valid_mask, ndvi, np.nan)
        cloud_masked_pct = round(
            (1 - np.count_nonzero(valid_mask) / valid_mask.size) * 100, 2
        )
        logger.info(f"[Sentinel2] Cloud/invalid pixels masked: {cloud_masked_pct}%")

        # 7. Clip to polygon if provided
        if polygon is not None:
            logger.info("[Sentinel2] Clipping to farm polygon...")
            ndvi, transform = self.clip_to_polygon(ndvi, transform, crs, polygon)

        # 8. Write outputs
        timestamp = datetime.datetime.now(datetime.UTC).strftime("%Y%m%dT%H%M%S")
        tiff_name = f"ndvi_{field_id}_{timestamp}.tif"
        png_name = f"ndvi_{field_id}_{timestamp}.png"

        tiff_path = self.write_geotiff(
            ndvi, transform, crs,
            os.path.join(output_dir, tiff_name)
        )
        png_path = self.write_png_preview(
            ndvi,
            os.path.join(output_dir, png_name)
        )

        # 9. Compute statistics
        stats = self.compute_statistics(ndvi)

        processing_time = round(time.time() - t_start, 2)
        logger.info(
            f"[Sentinel2] Done in {processing_time}s — "
            f"mean NDVI={stats.get('mean_ndvi')}, "
            f"valid pixels={stats.get('valid_pixel_percentage')}%"
        )

        # Compute raster bounds in CRS coordinates
        import rasterio.transform
        height, width = ndvi.shape
        bounds = rasterio.transform.array_bounds(height, width, transform)

        return {
            "field_id": field_id,
            "stats": stats,
            "cloud_masked_percentage": cloud_masked_pct,
            "ndvi_geotiff_path": tiff_path,
            "ndvi_preview_path": png_path,
            "ndvi_geotiff_filename": tiff_name,
            "ndvi_preview_filename": png_name,
            "crs": str(crs),
            "bounds": {
                "left": bounds[0],
                "bottom": bounds[1],
                "right": bounds[2],
                "top": bounds[3],
            },
            "safe_product": os.path.basename(safe_dir),
            "processing_time_sec": processing_time,
            "processed_at": datetime.datetime.now(datetime.UTC).isoformat(),
        }
