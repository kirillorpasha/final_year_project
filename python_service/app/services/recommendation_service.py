"""
Recommendation engine — hybrid logic layer.

Combines XGBoost probability output with technical indicator rules and a
volatility-based safety filter to produce a final BUY / HOLD / SELL label.
This prevents the system from acting as a pure black-box and adds an
interpretable, rule-based confirmation layer suitable for academic explanation.

Decision hierarchy:
  1. If max class probability < HOLD_UNCERTAINTY_FLOOR → HOLD (low confidence)
  2. If rolling_volatility > HIGH_VOLATILITY_THRESHOLD → HOLD (risk filter)
  3. BUY requires: buy_prob ≥ BUY_PROB_THRESHOLD AND bullish MA alignment
  4. SELL requires: sell_prob ≥ SELL_PROB_THRESHOLD AND bearish MA alignment
  5. Otherwise → keep highest-probability class as directional lean
"""

from __future__ import annotations

import logging

from app.utils.constants import (
    BUY_PROB_THRESHOLD,
    HIGH_VOLATILITY_THRESHOLD,
    HOLD_UNCERTAINTY_FLOOR,
    SELL_PROB_THRESHOLD,
)
from app.utils.helpers import clamp, safe_float

logger = logging.getLogger(__name__)


def _bullish_trend(sma10: float | None, sma20: float | None) -> bool:
    """SMA10 > SMA20 indicates short-term bullish momentum."""
    if sma10 is None or sma20 is None:
        return False
    return sma10 > sma20


def _bearish_trend(sma10: float | None, sma20: float | None) -> bool:
    """SMA10 < SMA20 indicates short-term bearish momentum."""
    if sma10 is None or sma20 is None:
        return False
    return sma10 < sma20


def generate_recommendation(
    probability_scores: dict[str, float],
    indicators: dict[str, float | None],
) -> tuple[str, float, str]:
    """
    Apply hybrid recommendation logic.

    Parameters
    ----------
    probability_scores : {"BUY": float, "HOLD": float, "SELL": float}
    indicators         : dict with keys sma_10, sma_20, rolling_volatility, rsi_14, macd, ...

    Returns
    -------
    (label, confidence, summary)
    """
    buy_p = probability_scores.get("BUY", 0.0)
    hold_p = probability_scores.get("HOLD", 0.0)
    sell_p = probability_scores.get("SELL", 0.0)
    max_p = max(buy_p, hold_p, sell_p)
    confidence = clamp(max_p)

    volatility = safe_float(indicators.get("rolling_volatility")) or 0.0
    sma10 = safe_float(indicators.get("sma_10"))
    sma20 = safe_float(indicators.get("sma_20"))

    # Step 1 — uncertainty floor
    if max_p < HOLD_UNCERTAINTY_FLOOR:
        return (
            "HOLD",
            confidence,
            "Model confidence is insufficient for a directional recommendation. "
            "A neutral stance is adopted to avoid acting on ambiguous signals.",
        )

    # Step 2 — volatility safety filter
    if volatility > HIGH_VOLATILITY_THRESHOLD:
        return (
            "HOLD",
            confidence,
            f"Elevated daily volatility ({volatility:.3f}) exceeds the risk threshold. "
            "The volatility filter overrides the directional signal to protect against "
            "unreliable recommendations in turbulent market conditions.",
        )

    # Step 3 — BUY
    if buy_p >= BUY_PROB_THRESHOLD and _bullish_trend(sma10, sma20):
        return (
            "BUY",
            confidence,
            f"Bullish short-horizon signal: model assigns {buy_p:.0%} probability "
            "to an upward move and trend indicators confirm positive short-term momentum.",
        )

    # Step 4 — SELL
    if sell_p >= SELL_PROB_THRESHOLD and _bearish_trend(sma10, sma20):
        return (
            "SELL",
            confidence,
            f"Bearish short-horizon signal: model assigns {sell_p:.0%} probability "
            "to a downward move and moving average alignment confirms the bearish trend.",
        )

    # Step 5 — highest probability class with weakened signal note
    if buy_p > sell_p and buy_p > hold_p:
        label = "BUY"
        summary = (
            f"Moderate bullish lean ({buy_p:.0%} model probability) without full "
            "trend confirmation. Signal should be treated with additional caution."
        )
    elif sell_p > buy_p and sell_p > hold_p:
        label = "SELL"
        summary = (
            f"Moderate bearish lean ({sell_p:.0%} model probability) without full "
            "trend confirmation. Signal should be treated with additional caution."
        )
    else:
        label = "HOLD"
        summary = (
            "No dominant directional signal. Mixed model probabilities and indicator "
            "conditions result in a neutral HOLD recommendation."
        )

    return label, confidence, summary


def assess_risk(
    volatility: float | None,
    confidence: float,
) -> dict[str, str]:
    """
    Produce a risk assessment payload.

    Returns
    -------
    {"level": "HIGH" | "MEDIUM" | "LOW", "volatility": str, "caution": str}
    """
    vol = volatility or 0.0

    if vol > HIGH_VOLATILITY_THRESHOLD:
        level, vol_desc = "HIGH", "Elevated"
        base_caution = (
            "High market volatility is detected. This recommendation carries significant "
            "uncertainty; position sizing and risk controls are strongly advised."
        )
    elif vol > 0.018:
        level, vol_desc = "MEDIUM", "Moderate"
        base_caution = (
            "Moderate market volatility is present. This recommendation should be "
            "interpreted as decision support rather than guaranteed advice."
        )
    else:
        level, vol_desc = "LOW", "Low"
        base_caution = (
            "Volatility is relatively contained at present. All market recommendations "
            "carry inherent uncertainty; past performance does not guarantee future results."
        )

    if confidence < 0.55:
        conf_note = " Model confidence is marginal — extra scrutiny is recommended."
    elif confidence < 0.70:
        conf_note = " Model confidence is moderate; the output reflects a probabilistic estimate."
    else:
        conf_note = ""

    return {
        "level": level,
        "volatility": vol_desc,
        "caution": base_caution + conf_note,
    }
