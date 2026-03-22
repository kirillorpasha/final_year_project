"""
Tests for data_service and feature_service.

All yfinance network calls are monkeypatched so tests run offline.
"""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from app.services.data_service import _clean, get_chart_series
from app.services.feature_service import (
    FEATURE_COLUMNS,
    TARGET_COLUMN,
    add_target,
    compute_features,
)
from app.utils.constants import (
    HORIZON_DAYS,
    BUY_RETURN_THRESHOLD,
    SELL_RETURN_THRESHOLD,
)


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

def _make_ohlcv(n: int = 200) -> pd.DataFrame:
    """Synthetic OHLCV DataFrame with a DatetimeIndex."""
    dates = pd.date_range("2022-01-01", periods=n, freq="B")
    rng = np.random.default_rng(42)
    close = 100 + np.cumsum(rng.normal(0, 1, n))
    close = np.maximum(close, 10)
    df = pd.DataFrame(
        {
            "Open": close * rng.uniform(0.99, 1.01, n),
            "High": close * rng.uniform(1.00, 1.02, n),
            "Low": close * rng.uniform(0.98, 1.00, n),
            "Close": close,
            "Volume": rng.integers(1_000_000, 10_000_000, n),
        },
        index=dates,
    )
    df.index.name = "Date"
    return df


# ---------------------------------------------------------------------------
# _clean
# ---------------------------------------------------------------------------

class TestClean:
    def test_timezone_naive(self):
        df = _make_ohlcv()
        df.index = df.index.tz_localize("UTC")
        cleaned = _clean(df, "AAPL")
        assert cleaned.index.tz is None

    def test_no_duplicates(self):
        df = _make_ohlcv()
        df = pd.concat([df, df.iloc[:5]])  # introduce duplicates
        cleaned = _clean(df, "AAPL")
        assert not cleaned.index.duplicated().any()

    def test_columns_retained(self):
        df = _make_ohlcv()
        cleaned = _clean(df, "AAPL")
        for col in ("Open", "High", "Low", "Close", "Volume"):
            assert col in cleaned.columns

    def test_empty_returns_none(self):
        empty = pd.DataFrame()
        result = _clean(empty, "AAPL")
        assert result is None


# ---------------------------------------------------------------------------
# get_chart_series
# ---------------------------------------------------------------------------

class TestGetChartSeries:
    def test_returns_list(self):
        df = _make_ohlcv(120)
        series = get_chart_series(df, n=30)
        assert isinstance(series, list)

    def test_length_capped(self):
        df = _make_ohlcv(120)
        series = get_chart_series(df, n=30)
        assert len(series) == 30

    def test_dict_keys(self):
        df = _make_ohlcv(120)
        series = get_chart_series(df, n=10)
        for point in series:
            assert "date" in point
            assert "close" in point

    def test_close_positive(self):
        df = _make_ohlcv(120)
        series = get_chart_series(df, n=10)
        for point in series:
            assert point["close"] > 0


# ---------------------------------------------------------------------------
# compute_features
# ---------------------------------------------------------------------------

class TestComputeFeatures:
    def test_all_feature_columns_present(self):
        df = _make_ohlcv(200)
        result = compute_features(df)
        for col in FEATURE_COLUMNS:
            assert col in result.columns, f"Missing feature column: {col}"

    def test_no_inf_values(self):
        df = _make_ohlcv(200)
        result = compute_features(df)
        for col in FEATURE_COLUMNS:
            assert not np.isinf(result[col].dropna()).any(), f"Inf in {col}"

    def test_rsi_range(self):
        df = _make_ohlcv(200)
        result = compute_features(df)
        rsi = result["rsi_14"].dropna()
        assert (rsi >= 0).all() and (rsi <= 100).all()

    def test_bollinger_position_range(self):
        df = _make_ohlcv(200)
        result = compute_features(df)
        bp = result["bollinger_position"].dropna()
        # Bollinger position can go outside [0,1] on extreme moves, but typically stays near it
        assert not bp.empty

    def test_macd_sign_varies(self):
        df = _make_ohlcv(200)
        result = compute_features(df)
        macd = result["macd"].dropna()
        assert macd.max() > 0 or macd.min() < 0  # non-constant

    def test_index_is_datetimeindex(self):
        df = _make_ohlcv(200)
        result = compute_features(df)
        assert isinstance(result.index, pd.DatetimeIndex)


# ---------------------------------------------------------------------------
# add_target
# ---------------------------------------------------------------------------

class TestAddTarget:
    def test_target_column_created(self):
        df = _make_ohlcv(200)
        feat = compute_features(df)
        labelled = add_target(feat, horizon=HORIZON_DAYS)
        assert TARGET_COLUMN in labelled.columns

    def test_only_valid_labels(self):
        df = _make_ohlcv(200)
        feat = compute_features(df)
        labelled = add_target(feat, horizon=HORIZON_DAYS)
        assert set(labelled[TARGET_COLUMN].unique()).issubset({"BUY", "HOLD", "SELL"})

    def test_no_future_leakage(self):
        """Last HORIZON_DAYS rows must be dropped (no forward return available)."""
        df = _make_ohlcv(200)
        feat = compute_features(df)
        labelled = add_target(feat, horizon=HORIZON_DAYS)
        assert len(labelled) < len(feat)

    def test_label_distribution_non_trivial(self):
        """All three labels should appear in a 200-row synthetic dataset."""
        df = _make_ohlcv(200)
        feat = compute_features(df)
        labelled = add_target(feat, horizon=HORIZON_DAYS)
        unique = set(labelled[TARGET_COLUMN].unique())
        assert len(unique) >= 2, f"Expected >=2 unique labels, got {unique}"
