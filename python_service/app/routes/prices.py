"""Batch current-price endpoint — returns latest closing price for each symbol."""

from __future__ import annotations

import logging
from datetime import date, timedelta

import yfinance as yf
from fastapi import APIRouter, Query

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/prices", tags=["prices"])


@router.get("")
def get_prices(symbols: str = Query(..., description="Comma-separated ticker symbols")) -> dict[str, float | None]:
    """
    Return the latest available closing price for each requested symbol.

    GET /prices?symbols=AAPL,TSLA,MSFT
    → {"AAPL": 215.23, "TSLA": 392.78, "MSFT": 420.10}
    """
    symbol_list = [s.strip().upper() for s in symbols.split(",") if s.strip()]
    if not symbol_list:
        return {}

    result: dict[str, float | None] = {}

    # yfinance batch download for the last 5 days (covers weekends/holidays)
    end = date.today().isoformat()
    start = (date.today() - timedelta(days=7)).isoformat()

    try:
        tickers = " ".join(symbol_list)
        df = yf.download(tickers, start=start, end=end, progress=False, auto_adjust=True)

        if df.empty:
            return {sym: None for sym in symbol_list}

        close = df["Close"] if "Close" in df.columns else df.xs("Close", axis=1, level=0)

        for sym in symbol_list:
            try:
                series = close[sym] if sym in close.columns else close
                last_val = series.dropna().iloc[-1]
                result[sym] = round(float(last_val), 2)
            except Exception:
                result[sym] = None

    except Exception as exc:
        logger.warning(f"Batch price fetch failed: {exc}")
        return {sym: None for sym in symbol_list}

    return result
