"""
Data ingestion service.

Downloads daily OHLCV data from Yahoo Finance via yfinance, cleans the
resulting DataFrame, and provides helpers for single-asset and multi-asset
downloads used by both training and inference pipelines.
"""

from __future__ import annotations

import logging
from datetime import date, timedelta
from typing import Optional

import pandas as pd
import yfinance as yf

from app.utils.constants import (
    ASSET_UNIVERSE,
    TRAINING_START_DATE,
    VALID_SYMBOLS,
)

logger = logging.getLogger(__name__)


def _clean(df: pd.DataFrame, symbol: str) -> pd.DataFrame:
    """Normalise column names, drop NaNs, sort chronologically."""
    # yfinance may return MultiIndex columns when downloading multiple tickers
    if isinstance(df.columns, pd.MultiIndex):
        df = df.xs(symbol, axis=1, level=1)

    # Standardise column names
    df.columns = [c.strip() for c in df.columns]

    required = {"Open", "High", "Low", "Close", "Volume"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"Downloaded data for {symbol} is missing columns: {missing}")

    df = df[list(required)].copy()

    # Ensure index is timezone-naive DatetimeIndex
    df.index = pd.to_datetime(df.index)
    if df.index.tz is not None:
        df.index = df.index.tz_localize(None)

    # Drop any rows with NaN in any required column
    df.dropna(subset=list(required), inplace=True)

    # Remove duplicate dates, keeping the last entry
    df = df[~df.index.duplicated(keep="last")]

    # Sort ascending by date
    df.sort_index(inplace=True)

    return df


def download_single(
    symbol: str,
    start: str = TRAINING_START_DATE,
    end: Optional[str] = None,
) -> pd.DataFrame:
    """
    Download daily OHLCV data for a single ticker.

    Parameters
    ----------
    symbol : str   Ticker symbol (must be in VALID_SYMBOLS for training).
    start  : str   ISO date string, e.g. "2016-01-01".
    end    : str   ISO date string or None (defaults to today).

    Returns
    -------
    pd.DataFrame with columns Open, High, Low, Close, Volume and DatetimeIndex.
    """
    if end is None:
        end = date.today().isoformat()

    logger.info(f"Downloading {symbol} ({start} → {end})")
    df = yf.download(symbol, start=start, end=end, progress=False, auto_adjust=True)

    if df.empty:
        raise ValueError(f"No data returned for symbol '{symbol}'. Check the ticker and date range.")

    return _clean(df, symbol)


def download_all_assets(
    start: str = TRAINING_START_DATE,
    end: Optional[str] = None,
) -> dict[str, pd.DataFrame]:
    """
    Download daily OHLCV data for the full asset universe.

    Returns
    -------
    dict mapping symbol → cleaned DataFrame
    """
    if end is None:
        end = date.today().isoformat()

    result: dict[str, pd.DataFrame] = {}
    for symbol in VALID_SYMBOLS:
        try:
            result[symbol] = download_single(symbol, start=start, end=end)
            logger.info(f"  {symbol}: {len(result[symbol])} rows")
        except Exception as exc:
            logger.warning(f"  {symbol}: download failed — {exc}")

    if not result:
        raise RuntimeError("Failed to download data for any asset in the universe.")

    return result


def get_chart_series(df: pd.DataFrame, n: int = 90) -> list[dict]:
    """
    Return the last n closing prices as a list of {date, close} dicts,
    suitable for injection into the frontend chart series.
    """
    subset = df["Close"].tail(n)
    return [
        {"date": idx.strftime("%Y-%m-%d"), "close": round(float(price), 4)}
        for idx, price in subset.items()
    ]
