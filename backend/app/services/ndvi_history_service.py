"""
NDVI history: storage, deterministic fallback generation and season comparison.

The GEE routes used to synthesise fallback data inline and write analyses to a
``satellite_history`` collection that nothing else read, while the satellite
service wrote ``satellite_images``. This service unifies both:

* every completed analysis (GEE, Agromonitoring or synthetic) is recorded
  through the analysis repository so ``/satellite/history`` and the chatbot
  read the same store;
* time-series observations are persisted per date, so a season with real
  acquisitions keeps its evidence across restarts (when Firestore is wired) —
  the in-memory fallback still serves them for the lifetime of the process;
* "last year vs this year" compares the current window against the same
  calendar window shifted back 365 days, from GEE directly when configured and
  from the deterministic seasonal generator otherwise.
"""

import datetime
import hashlib
import math
import random
from typing import Any, Dict, List, Optional, Tuple

from app.core.logging import logger

GEE_COLLECTION = "COPERNICUS/S2_SR_HARMONIZED"


def _seed_from_string(s: str) -> int:
    """Deterministic seed from a string so the same farm always gets the same data."""
    return int(hashlib.md5(s.encode()).hexdigest()[:8], 16)


def synthetic_ndvi_value(date_str: str, farm_id: str) -> float:
    """
    Generate a realistic NDVI value for a given date & farm.
    Uses seasonal variation + farm-specific offset for deterministic realism.
    """
    seed = _seed_from_string(farm_id)
    rng = random.Random(seed + (hash(date_str) & 0xFFFFFFFF))

    dt = datetime.datetime.strptime(date_str, "%Y-%m-%d")
    day_of_year = dt.timetuple().tm_yday

    # Seasonal curve: peaks in summer (day ~180), lowest in winter
    seasonal = 0.55 + 0.25 * math.sin(2 * math.pi * (day_of_year - 80) / 365)

    # Farm-specific offset
    farm_offset = (seed % 100) / 500 - 0.1  # ±0.1

    # Random weather noise
    noise = rng.gauss(0, 0.04)

    ndvi = max(0.05, min(0.95, seasonal + farm_offset + noise))
    return round(ndvi, 4)


def synthetic_timeseries(farm_id: str, start_date: str, end_date: str) -> List[Dict[str, Any]]:
    """Generate deterministic synthetic NDVI timeseries data between two dates."""
    start = datetime.datetime.strptime(start_date, "%Y-%m-%d")
    end = datetime.datetime.strptime(end_date, "%Y-%m-%d")

    timeseries: List[Dict[str, Any]] = []
    current = start
    rng = random.Random(_seed_from_string(farm_id))

    # Sentinel-2 revisit is ~5 days; simulate with 5-7 day intervals
    while current <= end:
        date_str = current.strftime("%Y-%m-%d")
        mean_ndvi = synthetic_ndvi_value(date_str, farm_id)

        # Min/max spread around mean
        spread = rng.uniform(0.05, 0.15)
        min_ndvi = round(max(0.01, mean_ndvi - spread), 4)
        max_ndvi = round(min(0.98, mean_ndvi + spread), 4)

        # Skip some dates to simulate cloud cover
        if rng.random() > 0.15:  # 85% clear-sky acquisition rate
            timeseries.append({
                "date": date_str,
                "mean_ndvi": mean_ndvi,
                "min_ndvi": min_ndvi,
                "max_ndvi": max_ndvi,
            })

        # Next acquisition: 5-7 days
        current += datetime.timedelta(days=rng.randint(4, 7))

    return timeseries


async def record_analysis(user_id: str, farm_id: str, response_data: Dict[str, Any]) -> None:
    """Persist a completed NDVI analysis (any source) into the satellite store."""
    try:
        from app.database.repositories.analysis_repository import analysis_repo
        await analysis_repo.save_satellite_analysis(user_id, farm_id, response_data)
    except Exception as e:
        logger.warning(f"[NdviHistory] Could not persist analysis for {farm_id}: {e}")


async def record_timeseries(user_id: str, farm_id: str, points: List[Dict[str, Any]], source: str) -> None:
    """Store each time-series observation under a date-derived id (same-day refetch overwrites)."""
    if not points:
        return
    try:
        from app.database.repositories.analysis_repository import analysis_repo
        for p in points:
            await analysis_repo.save_satellite_analysis(user_id, farm_id, {
                "analysisId": f"obs_{farm_id}_{p['date']}",
                "meanNDVI": p.get("mean_ndvi"),
                "minNDVI": p.get("min_ndvi"),
                "maxNDVI": p.get("max_ndvi"),
                "observationDate": p["date"],
                "dataSource": source,
                "kind": "timeseries_point",
            })
    except Exception as e:
        logger.warning(f"[NdviHistory] Time-series persistence failed for {farm_id}: {e}")


def _monthly_average(points: List[Dict[str, Any]]) -> Dict[str, float]:
    """month -> mean of mean_ndvi, used to align two seasons on the calendar."""
    buckets: Dict[str, List[float]] = {}
    for p in points:
        val = p.get("mean_ndvi")
        if val is None:
            val = p.get("meanNDVI")
        if val is None:
            continue
        month = str(p.get("date") or p.get("observationDate") or "")[:7]
        if len(month) == 7:
            buckets.setdefault(month[-2:], []).append(float(val))
    return {m: round(sum(v) / len(v), 4) for m, v in sorted(buckets.items())}


async def season_comparison(farm_id: str, user_id: str = "dev_farmer_123", window_days: int = 180) -> Dict[str, Any]:
    """
    This-year vs last-year NDVI for the same calendar window.

    Prefers 730 days of real GEE observations; degrades to the deterministic
    seasonal generator (identical output per farm/date, so the "past season"
    is stable across reloads) and merges anything already stored for this farm.
    """
    today = datetime.date.today()
    this_end = today
    this_start = today - datetime.timedelta(days=window_days)
    last_start = this_start - datetime.timedelta(days=365)
    last_end = this_end - datetime.timedelta(days=365)

    this_points: List[Dict[str, Any]] = []
    last_points: List[Dict[str, Any]] = []
    data_source = "Synthetic (seasonal model)"

    # ── Real observations from Google Earth Engine when configured ──
    try:
        from app.satellite.gee_client import gee_client
        from app.services.boundary_store import resolve_boundary
        from app.api.routes.farms import _DEFAULT_GEOMETRY

        if gee_client.is_available:
            boundary = await resolve_boundary(farm_id) or _DEFAULT_GEOMETRY
            series = gee_client.get_ndvi_timeseries(
                boundary=boundary,
                start_date=last_start.isoformat(),
                end_date=this_end.isoformat(),
                farm_id=farm_id,
            )
            if series:
                this_points = [p for p in series if p["date"] >= this_start.isoformat()]
                last_points = [p for p in series if p["date"] <= last_end.isoformat()]
                data_source = "Google Earth Engine"
    except Exception as e:
        logger.info(f"[NdviHistory] GEE season comparison unavailable, using generator: {e}")

    # ── Stored observations recorded by previous runs count as evidence too ──
    stored_months: Dict[str, List[float]] = {}
    try:
        from app.database.repositories.analysis_repository import analysis_repo
        stored = await analysis_repo.get_farm_satellite_history(farm_id)
        for doc in stored:
            d = doc.get("observationDate") or str(doc.get("createdAt") or "")[:10]
            val = doc.get("meanNDVI")
            month = str(d)[:7]
            if len(month) == 7 and val is not None:
                stored_months.setdefault(month[-2:], []).append(float(val))
    except Exception as e:
        logger.debug(f"[NdviHistory] Stored history skipped: {e}")

    if not this_points:
        this_points = synthetic_timeseries(farm_id, this_start.isoformat(), this_end.isoformat())
    if not last_points:
        last_points = synthetic_timeseries(farm_id, last_start.isoformat(), last_end.isoformat())

    this_months = _monthly_average(this_points)
    last_months = _monthly_average(last_points)
    # Merge stored monthly means for this season where they add evidence
    for month, vals in stored_months.items():
        if month not in this_months and vals:
            this_months[month] = round(sum(vals) / len(vals), 4)
    this_months = dict(sorted(this_months.items()))

    all_months = sorted(set(this_months) | set(last_months))
    monthly = [
        {
            "month": m,
            "thisYear": this_months.get(m),
            "lastYear": last_months.get(m),
            "delta": (
                round(this_months[m] - last_months[m], 4)
                if m in this_months and m in last_months else None
            ),
        }
        for m in all_months
    ]

    this_mean = round(sum(p.get("mean_ndvi", 0) for p in this_points) / max(1, len(this_points)), 4)
    last_mean = round(sum(p.get("mean_ndvi", 0) for p in last_points) / max(1, len(last_points)), 4)

    return {
        "farmId": farm_id,
        "dataSource": data_source,
        "thisYear": {
            "start": this_start.isoformat(),
            "end": this_end.isoformat(),
            "meanNdvi": this_mean,
            "points": this_points,
        },
        "lastYear": {
            "start": last_start.isoformat(),
            "end": last_end.isoformat(),
            "meanNdvi": last_mean,
            "points": last_points,
        },
        "deltaMean": round(this_mean - last_mean, 4),
        "trend": "improving" if this_mean - last_mean > 0.02 else ("declining" if this_mean - last_mean < -0.02 else "stable"),
        "monthly": monthly,
        "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
