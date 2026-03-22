"""
Feature engineering service.

Computes all 16 technical indicators from raw OHLCV data and produces
the target label column (BUY / HOLD / SELL) based on the 5-day
forward return.  Designed to be called identically during training
and inference — the only difference is that inference skips the target
computation (no future data available).
"""

from __future__ import annotations

import logging

import numpy as np
import pandas as pd

from app.utils.constants import (
    BUY_RETURN_THRESHOLD,
    FEATURE_COLUMNS,
    HORIZON_DAYS,
    SELL_RETURN_THRESHOLD,
    TARGET_COLUMN,
)

logger = logging.getLogger(__name__)


# ── Low-level indicator helpers ────────────────────────────────────────────────

def _rsi(close: pd.Series, period: int = 14) -> pd.Series:
    delta = close.diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    avg_gain = gain.ewm(com=period - 1, min_periods=period).mean()
    avg_loss = loss.ewm(com=period - 1, min_periods=period).mean()
    rs = avg_gain / avg_loss.replace(0, np.nan)
    return 100 - (100 / (1 + rs))


def _bollinger_position(close: pd.Series, period: int = 20, n_std: float = 2.0) -> pd.Series:
    """(price − lower_band) / (upper_band − lower_band), clamped to [0, 1]."""
    sma = close.rolling(period).mean()
    std = close.rolling(period).std(ddof=0)
    upper = sma + n_std * std
    lower = sma - n_std * std
    pos = (close - lower) / (upper - lower).replace(0, np.nan)
    return pos.clip(0, 1)


# ── Main feature engineering function ─────────────────────────────────────────

def compute_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Accept a cleaned OHLCV DataFrame (with DatetimeIndex) and return
    an enriched DataFrame containing all FEATURE_COLUMNS plus metadata
    columns (Open, High, Low, Close, Volume).

    Does NOT compute the target column; call add_target() separately
    when building a training dataset.
    """
    out = df.copy()
    close = out["Close"]
    volume = out["Volume"]

    # ── Returns ─────────────────────────────────────────────────────────────

    out["daily_return"] = close.pct_change()
    out["return_5d"] = close.pct_change(periods=5)
    out["return_10d"] = close.pct_change(periods=10)

    # ── Moving averages ──────────────────────────────────────────────────────

    out["sma_10"] = close.rolling(10).mean()
    out["sma_20"] = close.rolling(20).mean()
    out["sma_50"] = close.rolling(50).mean()

    out["ema_12"] = close.ewm(span=12, adjust=False).mean()
    out["ema_26"] = close.ewm(span=26, adjust=False).mean()

    # ── MACD ────────────────────────────────────────────────────────────────

    out["macd"] = out["ema_12"] - out["ema_26"]

    # ── RSI ─────────────────────────────────────────────────────────────────

    out["rsi_14"] = _rsi(close, 14)

    # ── Volatility ──────────────────────────────────────────────────────────

    out["rolling_volatility"] = out["daily_return"].rolling(20).std(ddof=0)

    # ── Bollinger position ───────────────────────────────────────────────────

    out["bollinger_position"] = _bollinger_position(close)

    # ── Volume ──────────────────────────────────────────────────────────────

    vol_ma = volume.rolling(20).mean()
    out["volume_change"] = (volume - vol_ma) / vol_ma.replace(0, np.nan)

    # ── Momentum ────────────────────────────────────────────────────────────

    out["momentum_5d"] = close / close.shift(5) - 1

    # ── Distance to moving averages ──────────────────────────────────────────

    out["distance_to_sma20"] = (close - out["sma_20"]) / out["sma_20"].replace(0, np.nan)
    out["distance_to_sma50"] = (close - out["sma_50"]) / out["sma_50"].replace(0, np.nan)

    return out


def add_target(df: pd.DataFrame, horizon: int = HORIZON_DAYS) -> pd.DataFrame:
    """
    Compute the forward return over `horizon` trading days and assign
    class labels (BUY / HOLD / SELL).  Rows without a computable forward
    price (last `horizon` rows) are dropped.
    """
    out = df.copy()
    future_return = out["Close"].shift(-horizon) / out["Close"] - 1
    out["future_return"] = future_return

    conditions = [
        future_return > BUY_RETURN_THRESHOLD,
        future_return < SELL_RETURN_THRESHOLD,
    ]
    choices = ["BUY", "SELL"]
    out[TARGET_COLUMN] = np.select(conditions, choices, default="HOLD")

    # Drop the last `horizon` rows (NaN forward return)
    out = out.dropna(subset=["future_return"])
    return out


def build_training_dataset(
    asset_dataframes: dict[str, pd.DataFrame],
    horizon: int = HORIZON_DAYS,
) -> pd.DataFrame:
    """
    Build a single combined training DataFrame from multiple asset DataFrames.

    Parameters
    ----------
    asset_dataframes : dict mapping symbol → raw OHLCV DataFrame
    horizon          : forward-return horizon in trading days

    Returns
    -------
    DataFrame with FEATURE_COLUMNS + TARGET_COLUMN, sorted by date.
    """
    frames = []
    for symbol, raw_df in asset_dataframes.items():
        try:
            featured = compute_features(raw_df)
            labelled = add_target(featured, horizon=horizon)
            # Drop rows with NaN in any feature column
            labelled = labelled.dropna(subset=FEATURE_COLUMNS)
            labelled["symbol"] = symbol
            frames.append(labelled)
            logger.info(f"  {symbol}: {len(labelled)} labelled samples")
        except Exception as exc:
            logger.warning(f"  {symbol}: feature engineering failed — {exc}")

    if not frames:
        raise RuntimeError("No valid training samples produced by feature engineering.")

    combined = pd.concat(frames, axis=0).sort_index()
    logger.info(
        f"Total training samples: {len(combined)} | "
        f"BUY={len(combined[combined[TARGET_COLUMN]=='BUY'])} "
        f"HOLD={len(combined[combined[TARGET_COLUMN]=='HOLD'])} "
        f"SELL={len(combined[combined[TARGET_COLUMN]=='SELL'])}"
    )
    return combined
