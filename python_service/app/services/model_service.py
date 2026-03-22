"""
Model service — load, save, and run inference with the XGBoost classifier.

The trained model artifact is stored at artifacts/xgb_model.pkl.
A label encoder maps integer class indices ↔ string labels (BUY/HOLD/SELL).
Model metadata including training metrics is saved to artifacts/model_metadata.json.
"""

from __future__ import annotations

import json
import logging
import os
from pathlib import Path
from typing import Optional

import joblib
import numpy as np
import pandas as pd

from app.utils.constants import (
    ARTIFACT_DIR,
    FEATURE_COLUMNS,
    LABEL_ENCODER_PATH,
    METADATA_PATH,
    MODEL_PATH,
)

logger = logging.getLogger(__name__)

# Module-level cache so we only load from disk once per process lifetime.
_model = None
_label_encoder = None
_metadata: dict = {}


def _ensure_artifact_dir() -> None:
    Path(ARTIFACT_DIR).mkdir(parents=True, exist_ok=True)


# ── Persistence ────────────────────────────────────────────────────────────────

def save_model(model, label_encoder, metadata: dict) -> None:
    _ensure_artifact_dir()
    joblib.dump(model, MODEL_PATH)
    joblib.dump(label_encoder, LABEL_ENCODER_PATH)
    with open(METADATA_PATH, "w") as fh:
        json.dump(metadata, fh, indent=2, default=str)
    logger.info(f"Model artifacts saved to {ARTIFACT_DIR}/")
    _invalidate_cache()


def load_model():
    """Load model + encoder from disk, using module-level cache."""
    global _model, _label_encoder, _metadata

    if _model is not None:
        return _model, _label_encoder, _metadata

    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(
            f"No trained model found at '{MODEL_PATH}'. "
            "Run POST /train or scripts/train_model.py first."
        )

    _model = joblib.load(MODEL_PATH)
    _label_encoder = joblib.load(LABEL_ENCODER_PATH)

    if os.path.exists(METADATA_PATH):
        with open(METADATA_PATH) as fh:
            _metadata = json.load(fh)

    logger.info(f"Loaded model '{_metadata.get('modelVersion', 'unknown')}' from disk")
    return _model, _label_encoder, _metadata


def _invalidate_cache() -> None:
    global _model, _label_encoder, _metadata
    _model = None
    _label_encoder = None
    _metadata = {}


def is_model_loaded() -> bool:
    return os.path.exists(MODEL_PATH)


def get_metadata() -> dict:
    if _metadata:
        return _metadata
    if os.path.exists(METADATA_PATH):
        with open(METADATA_PATH) as fh:
            return json.load(fh)
    return {}


# ── Inference ──────────────────────────────────────────────────────────────────

def predict_proba(feature_row) -> dict[str, float]:
    """
    Run inference on a single feature row (Series or DataFrame).

    Returns
    -------
    dict mapping class label → probability, e.g. {"BUY": 0.72, "HOLD": 0.18, "SELL": 0.10}
    """
    model, label_encoder, _ = load_model()

    # Convert a pandas Series (single row slice) to a proper 1-row DataFrame
    # with the correct column names so XGBoost does not misinterpret the row
    # index (date) as the feature name.
    if isinstance(feature_row, pd.Series):
        X = pd.DataFrame(
            [feature_row[FEATURE_COLUMNS].to_numpy()],
            columns=FEATURE_COLUMNS,
        )
    else:
        X = feature_row[FEATURE_COLUMNS]
    proba_array = model.predict_proba(X)[0]

    class_labels: list[str] = list(label_encoder.classes_)
    return {label: round(float(p), 4) for label, p in zip(class_labels, proba_array)}


def predict_dataset(X: pd.DataFrame) -> np.ndarray:
    """
    Run batch prediction on a full feature DataFrame.
    Returns an array of predicted class labels (strings).
    """
    model, label_encoder, _ = load_model()
    X_ordered = X[FEATURE_COLUMNS]
    predicted_indices = model.predict(X_ordered)
    return label_encoder.inverse_transform(predicted_indices)
