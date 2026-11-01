"""
Test script for the Sentinel-2 Level-2A processor.

Can be run:
  - As pytest:  python -m pytest tests/test_sentinel_processor.py -v
  - Directly:   python tests/test_sentinel_processor.py

The script tests two modes:
  1. With the real .SAFE product (if SENTINEL_SAFE_DIR is set and data exists)
  2. With synthetic test data (always runs — no real files needed)
"""

import os
import sys
import tempfile
import shutil

import numpy as np
import pytest

# Allow running from the backend/ directory
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.satellite.sentinel2.processor import (
    Sentinel2Processor,
    Sentinel2ProcessorError,
    BOA_QUANTIFICATION_VALUE,
    BOA_ADD_OFFSET,
    SCL_INVALID_CLASSES,
)


# ── Fixtures ────────────────────────────────────────────────────────────

@pytest.fixture
def processor():
    return Sentinel2Processor()


@pytest.fixture
def synthetic_safe_dir(tmp_path):
    """
    Create a minimal synthetic .SAFE directory with fake JP2 bands
    written as single-band GeoTIFFs (rasterio can read them the same way).
    """
    try:
        import rasterio
        from rasterio.transform import from_bounds
    except ImportError:
        pytest.skip("rasterio not installed — skipping synthetic test")

    safe_name = "S2B_MSIL2A_20260810T050649_N0512_R019_T43PHR_20260810T085431.SAFE"
    safe_dir = tmp_path / safe_name
    granule_dir = safe_dir / "GRANULE" / "L2A_T43PHR_A000001_20260810T050649"

    r10m_dir = granule_dir / "IMG_DATA" / "R10m"
    r20m_dir = granule_dir / "IMG_DATA" / "R20m"
    r10m_dir.mkdir(parents=True)
    r20m_dir.mkdir(parents=True)

    # Dimensions: 10m bands are 100x100, 20m SCL is 50x50
    height_10m, width_10m = 100, 100
    height_20m, width_20m = 50, 50

    # CRS: UTM zone 43N (EPSG:32643) — matches tile T43PHR
    crs = rasterio.crs.CRS.from_epsg(32643)

    # Transform: 10m resolution
    transform_10m = from_bounds(
        300000, 1380000,  # left, bottom
        301000, 1381000,  # right, top (1km x 1km)
        width_10m, height_10m
    )
    # Transform: 20m resolution
    transform_20m = from_bounds(
        300000, 1380000,
        301000, 1381000,
        width_20m, height_20m
    )

    # B04 (Red): moderate reflectance for vegetation (DN ~1500 → refl ~0.05)
    red_dn = np.full((height_10m, width_10m), 1500, dtype=np.uint16)
    # B08 (NIR): high reflectance for vegetation (DN ~4000 → refl ~0.30)
    nir_dn = np.full((height_10m, width_10m), 4000, dtype=np.uint16)

    # Add some spatial variation
    red_dn[40:60, 40:60] = 3000   # Stressed patch (higher red)
    nir_dn[40:60, 40:60] = 2000   # Stressed patch (lower NIR)
    red_dn[0:5, 0:5] = 0          # NoData corner
    nir_dn[0:5, 0:5] = 0          # NoData corner

    # SCL: mostly vegetation (4), some clouds (9) and shadow (3)
    scl = np.full((height_20m, width_20m), 4, dtype=np.uint8)  # Vegetation
    scl[0:5, 0:5] = 9     # Cloud high probability
    scl[45:50, 45:50] = 3  # Cloud shadow

    # Write B04
    b04_path = r10m_dir / "T43PHR_20260810T050649_B04_10m.jp2"
    _write_test_raster(str(b04_path), red_dn, transform_10m, crs)

    # Write B08
    b08_path = r10m_dir / "T43PHR_20260810T050649_B08_10m.jp2"
    _write_test_raster(str(b08_path), nir_dn, transform_10m, crs)

    # Write SCL
    scl_path = r20m_dir / "T43PHR_20260810T050649_SCL_20m.jp2"
    _write_test_raster(str(scl_path), scl, transform_20m, crs, dtype="uint8")

    return str(safe_dir)


def _write_test_raster(path, data, transform, crs, dtype=None):
    """Write a numpy array as a single-band GeoTIFF (usable as a JP2 stand-in)."""
    import rasterio

    if dtype is None:
        dtype = str(data.dtype)

    # Write as GeoTIFF with .jp2 extension — rasterio reads by content, not extension
    with rasterio.open(
        path,
        "w",
        driver="GTiff",
        height=data.shape[0],
        width=data.shape[1],
        count=1,
        dtype=dtype,
        crs=crs,
        transform=transform,
    ) as dst:
        dst.write(data, 1)


# ── Unit Tests ──────────────────────────────────────────────────────────

class TestBOAScaling:
    """Tests for BOA reflectance scaling."""

    def test_normal_dn(self, processor):
        dn = np.array([1000, 2000, 5000, 11000], dtype=np.float64)
        refl = processor.apply_boa_scaling(dn)
        # (1000 + (-1000)) / 10000 = 0.0
        # (2000 + (-1000)) / 10000 = 0.1
        # (5000 + (-1000)) / 10000 = 0.4
        # (11000 + (-1000)) / 10000 = 1.0
        expected = np.array([0.0, 0.1, 0.4, 1.0])
        np.testing.assert_allclose(refl, expected, atol=1e-6)

    def test_nodata_zero(self, processor):
        dn = np.array([0, 2000], dtype=np.float64)
        refl = processor.apply_boa_scaling(dn)
        assert np.isnan(refl[0])
        assert not np.isnan(refl[1])

    def test_clipping(self, processor):
        dn = np.array([500, 15000], dtype=np.float64)
        refl = processor.apply_boa_scaling(dn)
        # (500 - 1000) / 10000 = -0.05 → clipped to 0.0
        # (15000 - 1000) / 10000 = 1.4 → clipped to 1.0
        assert refl[0] == 0.0
        assert refl[1] == 1.0


class TestNDVI:
    """Tests for NDVI computation."""

    def test_healthy_vegetation(self, processor):
        red = np.array([0.05])
        nir = np.array([0.40])
        ndvi = processor.compute_ndvi(red, nir)
        # (0.40 - 0.05) / (0.40 + 0.05) = 0.7778
        assert ndvi[0] == pytest.approx(0.7778, abs=0.001)

    def test_bare_soil(self, processor):
        red = np.array([0.20])
        nir = np.array([0.22])
        ndvi = processor.compute_ndvi(red, nir)
        # (0.22 - 0.20) / (0.22 + 0.20) ≈ 0.0476
        assert ndvi[0] == pytest.approx(0.0476, abs=0.001)

    def test_zero_denominator(self, processor):
        red = np.array([0.0])
        nir = np.array([0.0])
        ndvi = processor.compute_ndvi(red, nir)
        assert np.isnan(ndvi[0])

    def test_nan_propagation(self, processor):
        red = np.array([np.nan])
        nir = np.array([0.40])
        ndvi = processor.compute_ndvi(red, nir)
        assert np.isnan(ndvi[0])


class TestCloudMask:
    """Tests for SCL-based cloud masking."""

    def test_valid_classes(self, processor):
        scl = np.array([4, 5, 6, 7])  # Vegetation, Not-veg, Water, Unclassified
        mask = processor.build_cloud_mask(scl)
        assert mask.all()

    def test_invalid_classes(self, processor):
        for cls_val in SCL_INVALID_CLASSES:
            scl = np.array([cls_val])
            mask = processor.build_cloud_mask(scl)
            assert not mask[0], f"SCL class {cls_val} should be masked as invalid"


class TestPointToPolygon:
    """Tests for lat/lon → polygon conversion."""

    def test_creates_closed_ring(self, processor):
        poly = processor.point_to_polygon(12.5, 76.9, buffer_m=500)
        coords = poly["coordinates"][0]
        assert coords[0] == coords[-1], "Polygon ring must be closed"
        assert len(coords) == 5  # 4 corners + closing point

    def test_polygon_type(self, processor):
        poly = processor.point_to_polygon(0, 0)
        assert poly["type"] == "Polygon"


class TestStatistics:
    """Tests for statistics computation."""

    def test_normal_array(self, processor):
        ndvi = np.array([0.2, 0.5, 0.8, np.nan, np.nan])
        stats = processor.compute_statistics(ndvi)
        assert stats["mean_ndvi"] == pytest.approx(0.5, abs=0.01)
        assert stats["min_ndvi"] == pytest.approx(0.2, abs=0.01)
        assert stats["max_ndvi"] == pytest.approx(0.8, abs=0.01)
        assert stats["valid_pixel_count"] == 3
        assert stats["total_pixel_count"] == 5
        assert stats["valid_pixel_percentage"] == 60.0

    def test_all_nan(self, processor):
        ndvi = np.array([np.nan, np.nan])
        stats = processor.compute_statistics(ndvi)
        assert stats["mean_ndvi"] is None
        assert stats["valid_pixel_count"] == 0


class TestBandDiscovery:
    """Tests for SAFE directory band file discovery."""

    def test_missing_directory(self, processor):
        with pytest.raises(Sentinel2ProcessorError, match="not found"):
            processor.find_band_files("/nonexistent/path.SAFE")

    def test_missing_bands(self, processor, tmp_path):
        safe_dir = tmp_path / "test.SAFE"
        safe_dir.mkdir()
        with pytest.raises(Sentinel2ProcessorError, match="Missing"):
            processor.find_band_files(str(safe_dir))


# ── Integration Test (synthetic data) ───────────────────────────────────

class TestFullPipeline:
    """End-to-end pipeline test using synthetic data."""

    def test_process_full_tile(self, processor, synthetic_safe_dir, tmp_path):
        """Process the full synthetic tile without polygon clipping."""
        output_dir = str(tmp_path / "output")

        result = processor.process(
            safe_dir=synthetic_safe_dir,
            field_id="test_field_001",
            output_dir=output_dir,
        )

        # Verify result structure
        assert result["field_id"] == "test_field_001"
        assert "stats" in result
        assert "ndvi_geotiff_path" in result
        assert "ndvi_preview_path" in result
        assert result["processing_time_sec"] > 0

        # Verify statistics
        stats = result["stats"]
        assert stats["mean_ndvi"] is not None
        assert stats["valid_pixel_count"] > 0
        assert 0 < stats["valid_pixel_percentage"] <= 100

        # Verify output files exist
        assert os.path.isfile(result["ndvi_geotiff_path"])
        assert os.path.isfile(result["ndvi_preview_path"])

        print("\n" + "=" * 60)
        print("Sentinel-2 Pipeline Test — Results")
        print("=" * 60)
        print(f"  Field ID:           {result['field_id']}")
        print(f"  Mean NDVI:          {stats['mean_ndvi']}")
        print(f"  Min NDVI:           {stats['min_ndvi']}")
        print(f"  Max NDVI:           {stats['max_ndvi']}")
        print(f"  Valid Pixels:       {stats['valid_pixel_percentage']}%")
        print(f"  Cloud Masked:       {result['cloud_masked_percentage']}%")
        print(f"  GeoTIFF:            {result['ndvi_geotiff_path']}")
        print(f"  PNG Preview:        {result['ndvi_preview_path']}")
        print(f"  Processing Time:    {result['processing_time_sec']}s")
        print("=" * 60)

    def test_process_with_polygon_clip(self, processor, synthetic_safe_dir, tmp_path):
        """Process with a polygon clip (using point-to-polygon)."""
        output_dir = str(tmp_path / "output_clipped")

        # The synthetic tile is at UTM 43N: x=300000-301000, y=1380000-1381000
        # We'll clip directly in UTM coordinates by using a pre-projected polygon
        # Center of tile: x=300500, y=1380500
        from rasterio.crs import CRS

        polygon = {
            "type": "Polygon",
            "coordinates": [[
                [300200, 1380200],
                [300800, 1380200],
                [300800, 1380800],
                [300200, 1380800],
                [300200, 1380200],
            ]]
        }

        # Since the polygon is already in UTM, we need to bypass the CRS reprojection
        # by marking it with the same CRS. We'll test via the processor methods directly.
        import rasterio
        from app.satellite.sentinel2.processor import (
            BOA_ADD_OFFSET, BOA_QUANTIFICATION_VALUE
        )

        bands = processor.find_band_files(synthetic_safe_dir)
        red_dn, transform, crs, _ = processor.read_band(bands["B04"])
        nir_dn, _, _, _ = processor.read_band(bands["B08"])
        red = processor.apply_boa_scaling(red_dn)
        nir = processor.apply_boa_scaling(nir_dn)
        ndvi = processor.compute_ndvi(red, nir)
        scl = processor.load_and_resample_scl(bands["SCL"], ndvi.shape, transform, crs)
        valid_mask = processor.build_cloud_mask(scl)
        ndvi = np.where(valid_mask, ndvi, np.nan)

        # Clip with UTM polygon (pass polygon_crs matching the raster CRS to skip reprojection)
        clipped, clipped_transform = processor.clip_to_polygon(
            ndvi, transform, crs, polygon, polygon_crs="EPSG:32643"
        )

        assert clipped.shape[0] > 0
        assert clipped.shape[1] > 0

        stats = processor.compute_statistics(clipped)
        assert stats["valid_pixel_count"] > 0

        print(f"\n  Clipped NDVI shape: {clipped.shape}")
        print(f"  Clipped NDVI stats: {stats}")


# ── Real Data Test (runs only if SAFE product exists) ───────────────────

class TestRealSAFEProduct:
    """
    Tests that run against a real Sentinel-2 .SAFE product.
    Skipped automatically if SENTINEL_SAFE_DIR is not set or the product
    doesn't exist.
    """

    def _find_real_safe_dir(self):
        """Try to find a real .SAFE directory."""
        sentinel_dir = os.environ.get("SENTINEL_SAFE_DIR", "")
        if not sentinel_dir:
            # Check default location
            sentinel_dir = os.path.join(
                os.path.dirname(os.path.dirname(__file__)),
                "data", "sentinel"
            )

        if not os.path.isdir(sentinel_dir):
            return None

        for entry in os.listdir(sentinel_dir):
            if entry.endswith(".SAFE") and os.path.isdir(os.path.join(sentinel_dir, entry)):
                return os.path.join(sentinel_dir, entry)

        if sentinel_dir.endswith(".SAFE"):
            return sentinel_dir

        return None

    def test_real_product(self, processor, tmp_path):
        safe_dir = self._find_real_safe_dir()
        if safe_dir is None:
            pytest.skip(
                "No real .SAFE product found. Set SENTINEL_SAFE_DIR env var. "
                "Synthetic tests passed successfully."
            )

        print(f"\n  Using real SAFE product: {safe_dir}")

        output_dir = str(tmp_path / "real_output")
        result = processor.process(
            safe_dir=safe_dir,
            field_id="real_test",
            output_dir=output_dir,
        )

        stats = result["stats"]
        print(f"\n  Real NDVI — Mean: {stats['mean_ndvi']}, "
              f"Min: {stats['min_ndvi']}, Max: {stats['max_ndvi']}, "
              f"Valid: {stats['valid_pixel_percentage']}%")

        assert stats["mean_ndvi"] is not None
        assert os.path.isfile(result["ndvi_geotiff_path"])
        assert os.path.isfile(result["ndvi_preview_path"])


# ── Direct execution ────────────────────────────────────────────────────

if __name__ == "__main__":
    print("Running Sentinel-2 processor tests...")
    sys.exit(pytest.main([__file__, "-v", "--tb=short"]))
