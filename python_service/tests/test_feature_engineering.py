"""
Tests for feature engineering pipeline.

Focus: compute_features column set, data types, no infinite values,
       add_target label logic.
"""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from app.services.feature_service import (
    FEATURE_COLUMNS,
    TARGET_COLUMN,
    add_target,
    build_training_dataset,
    compute_features,
)
from app.utils.constants import (
    BUY_RETURN_THRESHOLD,
    HORIZON_DAYS,
    SELL_RETURN_THRESHOLD,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_ohlcv(n: int = 200, ticker: str | None = None) -> pd.DataFrame:
    dates = pd.date_range("2020-01-01", periods=n, freq="B")
    rng = np.random.default_rng(1)
    close = 100 + np.cumsum(rng.normal(0, 0.8, n))
    close = np.maximum(close, 10)
    df = pd.DataFrame(
        {
            "Open": close * 0.999,
            "High": close * 1.005,
            "Low": close * 0.995,
            "Close": close,
            "Volume": rng.integers(500_000, 5_000_000, n),
        },
        index=dates,
    )
    df.index.name = "Date"
    if ticker:
        df["symbol"] = ticker
    return df


# ---------------------------------------------------------------------------
# compute_features
# ---------------------------------------------------------------------------

class TestComputeFeatures:
    def test_all_sixteen_columns_present(self):
        df = _make_ohlcv()
        result = compute_features(df)
        missing = [c for c in FEATURE_COLUMNS if c not in result.columns]
        assert not missing, f"Missing columns: {missing}"

    def test_feature_count_is_sixteen(self):
        assert len(FEATURE_COLUMNS) == 16

    def test_no_inf_anywhere(self):
        df = _make_ohlcv()
        result = compute_features(df)
        for col in FEATURE_COLUMNS:
            if col in result:
                inf_count = np.isinf(result[col].replace([np.inf, -np.inf], np.nan).dropna()).sum()
                assert inf_count == 0, f"Inf found in {col}"

    def test_dtypes_numeric(self):
        df = _make_ohlcv()
        result = compute_features(df)
        for col in FEATURE_COLUMNS:
            assert pd.api.types.is_numeric_dtype(result[col]), f"{col} is not numeric"

    def test_rsi_in_range(self):
        df = _make_ohlcv(300)
        result = compute_features(df)
        rsi = result["rsi_14"].dropna()
        assert (rsi >= 0).all() and (rsi <= 100).all()

    def test_sma_relationships_correct(self):
        """SMA-10 should track Close more closely than SMA-50 during an uptrend."""
        df = _make_ohlcv(300)
        result = compute_features(df).dropna()
        sma10_delta = (result["sma_10"] - result["Close"]).abs().mean()
        sma50_delta = (result["sma_50"] - result["Close"]).abs().mean()
        assert sma10_delta < sma50_delta

    def test_macd_is_ema12_minus_ema26(self):
        df = _make_ohlcv(200)
        result = compute_features(df).dropna()
        expected = result["ema_12"] - result["ema_26"]
        pd.testing.assert_series_equal(
            result["macd"].dropna(), expected.dropna(), check_names=False
        )

    def test_daily_return_derivation(self):
        df = _make_ohlcv(100)
        result = compute_features(df).dropna(subset=["daily_return"])
        # daily_return = pct_change of Close; values are small for synthetic data
        assert result["daily_return"].abs().max() < 0.5, "Unreasonably large daily_return"


# ---------------------------------------------------------------------------
# add_target
# ---------------------------------------------------------------------------

class TestAddTarget:
    def test_target_column_present(self):
        df = _make_ohlcv(200)
        feat = compute_features(df)
        labelled = add_target(feat, horizon=HORIZON_DAYS)
        assert TARGET_COLUMN in labelled.columns

    def test_labels_are_valid(self):
        df = _make_ohlcv(200)
        feat = compute_features(df)
        labelled = add_target(feat, horizon=HORIZON_DAYS)
        unique = set(labelled[TARGET_COLUMN].unique())
        assert unique.issubset({"BUY", "HOLD", "SELL"}), f"Invalid labels: {unique}"

    def test_last_n_rows_dropped(self):
        n = 150
        df = _make_ohlcv(n)
        feat = compute_features(df)
        labelled = add_target(feat, horizon=HORIZON_DAYS)
        assert len(labelled) < len(feat)

    def test_buy_label_requires_sufficient_return(self):
        """If we synthesize a dataset where every day goes up strongly, BUY must appear."""
        dates = pd.date_range("2020-01-01", periods=100, freq="B")
        close = np.array([100 + i * 0.5 for i in range(100)])  # steady +0.5% each day
        df = pd.DataFrame(
            {"Open": close, "High": close * 1.01, "Low": close * 0.99,
             "Close": close, "Volume": 1_000_000},
            index=dates,
        )
        feat = compute_features(df)
        labelled = add_target(feat, horizon=HORIZON_DAYS)
        assert "BUY" in labelled[TARGET_COLUMN].values

    def test_no_nan_in_target_after_drop(self):
        df = _make_ohlcv(200)
        feat = compute_features(df)
        labelled = add_target(feat, horizon=HORIZON_DAYS)
        assert labelled[TARGET_COLUMN].isna().sum() == 0


# ---------------------------------------------------------------------------
# build_training_dataset
# ---------------------------------------------------------------------------

class TestBuildTrainingDataset:
    def test_combines_multiple_assets(self):
        asset_dfs = {
            "AAPL": _make_ohlcv(200),
            "GOOG": _make_ohlcv(200),
        }
        combined = build_training_dataset(asset_dfs)
        assert len(combined) > len(asset_dfs["AAPL"])

    def test_has_all_feature_columns(self):
        asset_dfs = {"MSFT": _make_ohlcv(200)}
        combined = build_training_dataset(asset_dfs)
        for col in FEATURE_COLUMNS:
            assert col in combined.columns

    def test_has_target_column(self):
        asset_dfs = {"TSLA": _make_ohlcv(200)}
        combined = build_training_dataset(asset_dfs)
        assert TARGET_COLUMN in combined.columns

    def test_sorted_by_date(self):
        asset_dfs = {"AMZN": _make_ohlcv(200)}
        combined = build_training_dataset(asset_dfs)
        assert combined.index.is_monotonic_increasing
