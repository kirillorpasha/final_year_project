"""
Tests for model_service: save/load cycle, predict_proba type/shape, cache invalidation.

All tests use a tiny synthetic XGBoost model so they run without
downloading real data or requiring pre-trained artifacts.
"""

from __future__ import annotations

import json
import tempfile
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
import xgboost as xgb
from sklearn.preprocessing import LabelEncoder

from app.services import model_service as ms
from app.utils.constants import FEATURE_COLUMNS


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _tiny_model_and_le() -> tuple[xgb.XGBClassifier, LabelEncoder, dict]:
    """Train a tiny XGBoost model on random data for testing."""
    rng = np.random.default_rng(0)
    n = 120
    X = rng.normal(0, 1, (n, len(FEATURE_COLUMNS)))
    y_str = np.random.choice(["BUY", "HOLD", "SELL"], n)

    le = LabelEncoder()
    le.fit(["BUY", "HOLD", "SELL"])
    y_enc = le.transform(y_str)

    model = xgb.XGBClassifier(
        objective="multi:softprob",
        num_class=3,
        n_estimators=10,
        max_depth=2,
        random_state=42,
    )
    model.fit(X, y_enc)

    metadata = {
        "modelVersion": "test-v1",
        "trainingDate": "2024-01-01",
        "assetUniverse": ["AAPL"],
        "featureList": FEATURE_COLUMNS,
        "trainWindow": {"start": "2016-01-01", "end": "2022-01-01"},
        "valWindow": {"start": "2022-01-01", "end": "2023-01-01"},
        "testWindow": {"start": "2023-01-01", "end": "present"},
        "metrics": {"test": {"accuracy": 0.5}},
    }
    return model, le, metadata


def _sample_feature_row() -> pd.Series:
    rng = np.random.default_rng(0)
    values = rng.normal(0, 1, len(FEATURE_COLUMNS))
    return pd.Series(values, index=FEATURE_COLUMNS)


# ---------------------------------------------------------------------------
# save / load cycle
# ---------------------------------------------------------------------------

class TestSaveLoad:
    def test_save_creates_files(self, tmp_path, monkeypatch):
        monkeypatch.setattr(ms, "MODEL_PATH", tmp_path / "model.pkl")
        monkeypatch.setattr(ms, "LABEL_ENCODER_PATH", tmp_path / "le.pkl")
        monkeypatch.setattr(ms, "METADATA_PATH", tmp_path / "meta.json")
        monkeypatch.setattr(ms, "_model", None)
        monkeypatch.setattr(ms, "_label_encoder", None)
        monkeypatch.setattr(ms, "_metadata", None)

        model, le, meta = _tiny_model_and_le()
        ms.save_model(model, le, meta)

        assert (tmp_path / "model.pkl").exists()
        assert (tmp_path / "le.pkl").exists()
        assert (tmp_path / "meta.json").exists()

    def test_metadata_json_content(self, tmp_path, monkeypatch):
        monkeypatch.setattr(ms, "MODEL_PATH", tmp_path / "model.pkl")
        monkeypatch.setattr(ms, "LABEL_ENCODER_PATH", tmp_path / "le.pkl")
        monkeypatch.setattr(ms, "METADATA_PATH", tmp_path / "meta.json")
        monkeypatch.setattr(ms, "_model", None)
        monkeypatch.setattr(ms, "_label_encoder", None)
        monkeypatch.setattr(ms, "_metadata", None)

        model, le, meta = _tiny_model_and_le()
        ms.save_model(model, le, meta)

        with open(tmp_path / "meta.json") as f:
            loaded = json.load(f)
        assert loaded["modelVersion"] == "test-v1"

    def test_load_populates_cache(self, tmp_path, monkeypatch):
        monkeypatch.setattr(ms, "MODEL_PATH", tmp_path / "model.pkl")
        monkeypatch.setattr(ms, "LABEL_ENCODER_PATH", tmp_path / "le.pkl")
        monkeypatch.setattr(ms, "METADATA_PATH", tmp_path / "meta.json")
        monkeypatch.setattr(ms, "_model", None)
        monkeypatch.setattr(ms, "_label_encoder", None)
        monkeypatch.setattr(ms, "_metadata", None)

        model, le, meta = _tiny_model_and_le()
        ms.save_model(model, le, meta)

        # Clear cache and reload
        monkeypatch.setattr(ms, "_model", None)
        monkeypatch.setattr(ms, "_label_encoder", None)
        monkeypatch.setattr(ms, "_metadata", None)

        loaded_model = ms.load_model()
        assert loaded_model is not None
        assert ms.is_model_loaded()

    def test_is_model_loaded_false_when_no_artifact(self, tmp_path, monkeypatch):
        monkeypatch.setattr(ms, "MODEL_PATH", tmp_path / "nonexistent.pkl")
        monkeypatch.setattr(ms, "LABEL_ENCODER_PATH", tmp_path / "nonexistent_le.pkl")
        monkeypatch.setattr(ms, "METADATA_PATH", tmp_path / "nonexistent.json")
        monkeypatch.setattr(ms, "_model", None)
        monkeypatch.setattr(ms, "_label_encoder", None)
        monkeypatch.setattr(ms, "_metadata", None)

        assert not ms.is_model_loaded()


# ---------------------------------------------------------------------------
# predict_proba
# ---------------------------------------------------------------------------

class TestPredictProba:
    def _setup(self, monkeypatch, tmp_path):
        model, le, meta = _tiny_model_and_le()
        monkeypatch.setattr(ms, "MODEL_PATH", tmp_path / "model.pkl")
        monkeypatch.setattr(ms, "LABEL_ENCODER_PATH", tmp_path / "le.pkl")
        monkeypatch.setattr(ms, "METADATA_PATH", tmp_path / "meta.json")
        monkeypatch.setattr(ms, "_model", model)
        monkeypatch.setattr(ms, "_label_encoder", le)
        monkeypatch.setattr(ms, "_metadata", meta)

    def test_returns_dict_with_three_keys(self, monkeypatch, tmp_path):
        self._setup(monkeypatch, tmp_path)
        row = _sample_feature_row()
        result = ms.predict_proba(row)
        assert set(result.keys()) == {"BUY", "HOLD", "SELL"}

    def test_probabilities_sum_to_one(self, monkeypatch, tmp_path):
        self._setup(monkeypatch, tmp_path)
        row = _sample_feature_row()
        result = ms.predict_proba(row)
        total = sum(result.values())
        assert abs(total - 1.0) < 1e-4

    def test_probabilities_non_negative(self, monkeypatch, tmp_path):
        self._setup(monkeypatch, tmp_path)
        row = _sample_feature_row()
        result = ms.predict_proba(row)
        for k, v in result.items():
            assert v >= 0, f"Negative probability for {k}: {v}"

    def test_values_are_floats(self, monkeypatch, tmp_path):
        self._setup(monkeypatch, tmp_path)
        row = _sample_feature_row()
        result = ms.predict_proba(row)
        for k, v in result.items():
            assert isinstance(v, float), f"{k} is not float"
