"""Shared utility functions used across the ML service."""

from __future__ import annotations

import math
from datetime import datetime, timezone
from typing import Any


def safe_float(value: Any, decimals: int = 4) -> float | None:
    """Convert value to float, returning None for NaN / Inf."""
    try:
        v = float(value)
        if math.isnan(v) or math.isinf(v):
            return None
        return round(v, decimals)
    except (TypeError, ValueError):
        return None


def utc_now_iso() -> str:
    """Return current UTC time as ISO-8601 string."""
    return datetime.now(timezone.utc).isoformat()


def pct(value: float) -> float:
    """Express a decimal fraction as a percentage rounded to 2 dp."""
    return round(value * 100, 2)


def clamp(value: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, value))
