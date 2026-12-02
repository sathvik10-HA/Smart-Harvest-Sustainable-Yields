"""
Crop yield prediction model (ridge regression, numpy-only).

The project cannot ship a real multi-season ground-truth dataset, so the model
is trained at import time on a synthetic agronomic dataset generated from the
same crop knowledge base that powers the recommendation engine (yield
potential, preferred pH window, water demand per crop). Each sample links six
field features — season-mean NDVI, peak NDVI, rainfall, mean temperature, soil
pH and nitrogen supply — to a plausible fraction of that crop's potential
yield, including stress responses (deficit AND excess water, heat, pH
deviation, diminishing returns on nitrogen).

Modelling choice: yield suitability is a *product* of stress factors, so the
regression runs in log space over a transformed design matrix (water deficit,
quadratic temperature deviation, pH excursion, nitrogen saturation, plus
per-crop offsets). That keeps the estimator a closed-form ridge regression —
no scikit-learn dependency, interpretable coefficients, deterministic (fixed
seed) training in milliseconds at import — while fitting the generative
process nearly exactly.

When a farm accumulates real recorded yields (``yield_history`` collection),
``refit()`` re-trains the model on stored observations blended with the
synthetic priors, turning the estimator progressively data-driven.
"""

import datetime
import math
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

from app.core.logging import logger
from app.recommendations.crop_knowledge import CROP_KNOWLEDGE, resolve_crop

# Raw field features the API speaks in (stored with every prediction/record)
FEATURES = [
    "mean_ndvi",
    "peak_ndvi",
    "rainfall_mm",
    "mean_temp_c",
    "soil_ph",
    "nitrogen_kg_ha",
]

TRAIN_SAMPLES = 4000
RANDOM_SEED = 20260201

_CROP_NAMES = list(CROP_KNOWLEDGE.keys())
_CROP_INDEX = {name: i for i, name in enumerate(_CROP_NAMES)}


def _stress_terms(raw: Dict[str, float], water_demand_mm: float,
                  ph_lo: float, ph_hi: float) -> List[float]:
    """Transformed stress columns (log-suitability is ~linear in these)."""
    ndvi_eff = min(1.0, max(0.05, (raw["mean_ndvi"] - 0.18) / 0.62))
    ndvi_peak_bonus = max(0.0, raw["peak_ndvi"] - raw["mean_ndvi"])

    ratio = raw["rainfall_mm"] / max(1.0, water_demand_mm)
    water_deficit = max(0.0, 1.0 - ratio)
    water_excess = max(0.0, ratio - 1.25)

    temp_dev = (raw["mean_temp_c"] - 24.0) / 5.5

    ph_excursion = max(0.0, ph_lo - raw["soil_ph"], raw["soil_ph"] - ph_hi)

    n = raw["nitrogen_kg_ha"]
    n_sat = 1.0 - math.exp(-max(0.0, n) / 70.0)
    n_toxic = max(0.0, n - 280.0) / 100.0

    return [
        math.log(max(ndvi_eff, 0.02)),
        min(0.25, ndvi_peak_bonus),
        -water_deficit,
        water_excess,
        temp_dev,
        temp_dev * temp_dev,
        -ph_excursion,
        n_sat,
        -n_toxic,
    ]


_STRESS_COLS = len(_stress_terms(
    {"mean_ndvi": 0.6, "peak_ndvi": 0.7, "rainfall_mm": 500.0,
     "mean_temp_c": 25.0, "soil_ph": 6.8, "nitrogen_kg_ha": 100.0}, 500.0, 6.0, 7.5))


def _design_row(crop_canonical: Optional[str], raw: Dict[str, float]) -> List[float]:
    """Intercept + stress transforms + one-hot crop offsets."""
    profile = CROP_KNOWLEDGE.get(crop_canonical or "")
    demand = float(profile["water_mm_total"]) if profile else 550.0
    lo, hi = profile["soil_ph"] if profile else (6.0, 7.5)
    row = [1.0] + _stress_terms(raw, demand, lo, hi)
    onehot = [0.0] * len(_CROP_NAMES)
    if crop_canonical in _CROP_INDEX:
        onehot[_CROP_INDEX[crop_canonical]] = 1.0
    return row + onehot


def _profile_for(crop_type: Optional[str]) -> Tuple[Optional[str], Dict[str, float]]:
    canonical = resolve_crop(crop_type)
    return canonical, CROP_KNOWLEDGE.get(canonical or "", {})  # type: ignore[arg-type]


def _sample_raw(rng: np.random.Generator, profile: Dict[str, Any]) -> Dict[str, float]:
    lo, hi = profile.get("soil_ph", (6.0, 7.5))
    demand = float(profile.get("water_mm_total", 550.0))
    mean_ndvi = float(np.clip(rng.normal(0.58, 0.14), 0.15, 0.92))
    return {
        "mean_ndvi": mean_ndvi,
        "peak_ndvi": min(0.95, mean_ndvi + float(rng.uniform(0.05, 0.22))),
        "rainfall_mm": float(rng.uniform(0.35 * demand, 1.9 * demand)),
        "mean_temp_c": float(rng.normal(24.5, 5.0)),
        "soil_ph": float(rng.uniform(max(4.5, lo - 1.8), min(8.8, hi + 1.8))),
        "nitrogen_kg_ha": float(rng.uniform(0.0, 360.0)),
    }


def _generate_training_set(rng: np.random.Generator) -> Tuple[np.ndarray, np.ndarray]:
    """Synthetic (design row -> log normalised yield) pairs from crop knowledge."""
    X = np.zeros((TRAIN_SAMPLES, 1 + _STRESS_COLS + len(_CROP_NAMES)))
    y = np.zeros(TRAIN_SAMPLES)

    for i in range(TRAIN_SAMPLES):
        canonical = _CROP_NAMES[int(rng.integers(len(_CROP_NAMES)))]
        profile = CROP_KNOWLEDGE[canonical]
        raw = _sample_raw(rng, profile)
        X[i] = _design_row(canonical, raw)
        # _log_suitability is already in log space; add small log-normal noise
        stress = _log_suitability(X[i])
        y[i] = stress + float(rng.normal(0.0, 0.05))

    return X, np.clip(y, math.log(0.04), math.log(1.2))


def _log_suitability(design_row: List[float]) -> float:
    """Ground-truth log suitability from the generative weights (module constants)."""
    # [1, ndvi, peak, deficit, excess, temp, temp^2, ph, nsat, ntox, ...onehot]
    w = [-0.42, 0.95, 0.55, -0.85, -0.50, -0.18, -0.38, -0.45, 0.60, -0.25]
    n_stress_cols = len(w)
    s = sum(wi * xi for wi, xi in zip(w, design_row[:n_stress_cols]))
    crop_offsets = np.asarray(design_row[n_stress_cols:])
    return s + float(np.dot(crop_offsets, _CROP_OFFSETS))


_CROP_OFFSETS = np.zeros(len(_CROP_NAMES))
for _i, _name in enumerate(_CROP_NAMES):
    # Small per-crop residual offsets so one-hot terms carry real signal
    _CROP_OFFSETS[_i] = ((hash(_name) & 0xFF) / 255.0 - 0.5) * 0.16


class YieldModel:
    """Closed-form ridge regression on the log-space stress design matrix."""

    def __init__(self) -> None:
        self.beta: Optional[np.ndarray] = None
        self.sigma: float = 0.05
        self.train_r2: float = 0.0
        self.samples: int = 0
        self.trained_at: Optional[str] = None
        self.mode: str = "synthetic-prior"
        self.fit()

    # ── training ──────────────────────────────────────────────────────────
    def fit(self, rows: Optional[List[List[float]]] = None,
            targets: Optional[List[float]] = None, lam: float = 1e-3) -> None:
        if rows is None or targets is None:
            rng = np.random.default_rng(RANDOM_SEED)
            X, y = _generate_training_set(rng)
            self.mode = "synthetic-prior"
        else:
            X = np.asarray(rows, dtype=float)
            y = np.asarray(targets, dtype=float)
            self.mode = "refit-with-recorded-yields"

        Z1 = X  # design matrix already carries an intercept column
        penalty = np.eye(Z1.shape[1]) * lam
        penalty[0, 0] = 0.0  # never penalise the intercept
        theta = np.linalg.solve(Z1.T @ Z1 + penalty, Z1.T @ y)

        pred = Z1 @ theta
        resid = y - pred
        self.beta = theta
        self.sigma = float(max(0.01, resid.std()))
        ss_tot = float(((y - y.mean()) ** 2).sum()) or 1.0
        self.train_r2 = round(1.0 - float((resid ** 2).sum()) / ss_tot, 4)
        self.samples = int(len(y))
        self.trained_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
        logger.info(
            f"[YieldModel] trained ({self.mode}) on {self.samples} samples, R2={self.train_r2}"
        )

    def refit(self, real: List[Dict[str, Any]]) -> None:
        """Blend recorded (feature row, actual/potential) pairs with synthetic priors."""
        if not real:
            return
        rows, targets = [], []
        for rec in real:
            feats = rec.get("features") or {}
            potential = float(rec.get("potential_t_ha") or rec.get("potentialTHa") or 1.0) or 1.0
            actual = rec.get("actualTHa") if rec.get("actualTHa") is not None else rec.get("actual_t_ha")
            if actual is None or not all(f in feats for f in FEATURES):
                continue
            canonical = resolve_crop(rec.get("crop"))
            rows.append(_design_row(canonical, {f: float(feats[f]) for f in FEATURES}))
            targets.append(math.log(min(1.15, max(0.05, float(actual) / potential))))
        if len(rows) < 3:
            return
        rng = np.random.default_rng(RANDOM_SEED)
        X_syn, y_syn = _generate_training_set(rng)
        # Duplicate real evidence so it carries weight next to 4 000 synthetic rows
        reps = max(1, TRAIN_SAMPLES // max(1, len(rows)) // 4)
        X = np.vstack([X_syn, np.tile(np.asarray(rows), (reps, 1))])
        yv = np.concatenate([y_syn, np.tile(np.asarray(targets), reps)])
        self.fit(X.tolist(), yv.tolist())

    # ── inference ─────────────────────────────────────────────────────────
    def normalised_yield(self, crop_type: Optional[str], features: Dict[str, float]) -> float:
        canonical, _ = _profile_for(crop_type)
        row = np.asarray(_design_row(canonical, {f: float(features[f]) for f in FEATURES}))
        return float(np.clip(math.exp(row @ self.beta), 0.05, 1.15))

    def predict(self, crop_type: str, features: Dict[str, float]) -> Dict[str, Any]:
        canonical, profile = _profile_for(crop_type)
        potential = float(profile.get("yield_potential_t_ha", 3.0))

        frac = self.normalised_yield(crop_type, features)
        est = max(0.05, frac * potential)
        # Multiplicative 95 % band from the log-space residual std
        band_factor = math.exp(1.96 * self.sigma)

        factors: List[str] = []
        ndvi = features.get("mean_ndvi", 0.0)
        factors.append(
            "canopy vigour " + ("strong" if ndvi >= 0.65 else "moderate" if ndvi >= 0.45 else "low")
        )
        if profile:
            demand = profile.get("water_mm_total", 550.0)
            ratio = features.get("rainfall_mm", 0.0) / max(1.0, demand)
            factors.append(
                "water supply " + ("excessive" if ratio > 1.3 else "adequate" if ratio >= 0.8 else "deficit")
            )
            lo, hi = profile.get("soil_ph", (6.0, 7.5))
            ph = features.get("soil_ph", 7.0)
            factors.append("soil pH " + ("within" if lo <= ph <= hi else "outside") + f" preferred range ({lo}-{hi})")
        t = features.get("mean_temp_c", 24.0)
        factors.append("temperature " + ("stress" if (t > 32 or t < 14) else "comfortable"))

        return {
            "crop": canonical or crop_type or "Unknown",
            "knownCrop": bool(profile),
            "predictedYieldTHa": round(est, 2),
            "confidenceLowTHa": round(max(0.05, est / band_factor), 2),
            "confidenceHighTHa": round(est * band_factor, 2),
            "quintalsPerHectare": round(est * 10.0, 1),
            "percentOfPotential": round(100.0 * min(1.0, est / potential), 1),
            "potentialTHa": potential,
            "yieldIndex": round(frac, 4),
            "dominantFactors": factors,
        }


_yield_model: Optional[YieldModel] = None


def get_yield_model() -> YieldModel:
    global _yield_model
    if _yield_model is None:
        _yield_model = YieldModel()
    return _yield_model


def model_card() -> Dict[str, Any]:
    m = get_yield_model()
    return {
        "type": "Ridge regression on log-space stress design (numpy closed-form)",
        "features": FEATURES,
        "trainingSamples": m.samples,
        "trainR2": m.train_r2,
        "residualStdLog": round(m.sigma, 4),
        "mode": m.mode,
        "trainedAt": m.trained_at,
        "note": (
            "Trained on a synthetic agronomic dataset derived from the crop knowledge "
            "base; automatically refits as recorded harvest yields accumulate."
        ),
    }
