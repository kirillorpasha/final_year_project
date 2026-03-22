"""
Explanation service.

Generates structured explanation payloads using GPT-4o when an OPENAI_API_KEY
is set, with automatic fallback to deterministic rule-based text.
"""

from __future__ import annotations

import json
import logging
import os

from app.utils.constants import RSI_OVERBOUGHT, RSI_OVERSOLD
from app.utils.helpers import safe_float

logger = logging.getLogger(__name__)

try:
    from openai import OpenAI as _OpenAI
    _openai_available = True
except ImportError:
    _openai_available = False


def _llm_explanation(
    label: str,
    probability_scores: dict[str, float],
    indicators: dict[str, float | None],
) -> dict | None:
    """Call GPT-4o to generate explanation. Returns None if unavailable or fails."""
    api_key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not _openai_available or not api_key:
        return None
    try:
        rsi  = indicators.get("rsi_14")
        macd = indicators.get("macd")
        s10  = indicators.get("sma_10")
        s20  = indicators.get("sma_20")
        vol  = indicators.get("rolling_volatility")
        mom  = indicators.get("momentum_5d")
        buy_p  = probability_scores.get("BUY",  0)
        hold_p = probability_scores.get("HOLD", 0)
        sell_p = probability_scores.get("SELL", 0)

        prompt = (
            f"You are a professional quantitative analyst. Based on the XGBoost model output "
            f"and technical indicators below, write a structured explanation for a {label} recommendation."
            f"\n\nModel probabilities: BUY={buy_p:.1%}, HOLD={hold_p:.1%}, SELL={sell_p:.1%}"
            f"\nRSI(14): {f'{rsi:.1f}' if rsi is not None else 'N/A'}"
            f"\nMACD: {f'{macd:.4f}' if macd is not None else 'N/A'}"
            f"\nSMA10: {f'${s10:.2f}' if s10 is not None else 'N/A'}"
            f"\nSMA20: {f'${s20:.2f}' if s20 is not None else 'N/A'}"
            f"\nDaily Volatility: {f'{vol*100:.2f}%' if vol is not None else 'N/A'}"
            f"\n5-day Momentum: {f'{mom*100:.2f}%' if mom is not None else 'N/A'}"
            f"\n\nRespond ONLY with a JSON object with these exact keys:"
            f"\n{{\"headline\": \"<one clear sentence>\","
            f" \"reasons\": [\"<RSI insight>\", \"<MA/trend insight>\", \"<MACD insight>\", \"<volatility insight>\", \"<momentum/probability insight>\"],"
            f" \"riskNote\": \"<one sentence risk caution>\"}}"
        )
        client = _OpenAI(api_key=api_key)
        resp = client.chat.completions.create(
            model="gpt-4o",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            temperature=0.25,
            max_tokens=700,
        )
        parsed = json.loads(resp.choices[0].message.content)
        if (
            isinstance(parsed.get("reasons"), list)
            and len(parsed["reasons"]) >= 3
            and isinstance(parsed.get("headline"), str)
        ):
            return parsed
    except Exception as exc:
        logger.warning(f"OpenAI explanation unavailable, using rule-based fallback: {exc}")
    return None


def _rsi_reason(rsi: float | None) -> str:
    if rsi is None:
        return "RSI data was unavailable for this analysis."
    if rsi < RSI_OVERSOLD:
        return f"RSI ({rsi:.1f}) is in oversold territory (< 30), suggesting potential mean-reversion opportunity."
    if rsi > RSI_OVERBOUGHT:
        return f"RSI ({rsi:.1f}) is in overbought territory (> 70) — caution is warranted for new long positions."
    if rsi >= 50:
        return f"RSI ({rsi:.1f}) is above 50, indicating a bullish momentum bias without being overbought."
    return f"RSI ({rsi:.1f}) is below 50, indicating a mild bearish momentum bias."


def _ma_reason(sma10: float | None, sma20: float | None, sma50: float | None) -> str:
    if sma10 is None or sma20 is None:
        return "Moving average data was insufficient for trend confirmation."
    if sma50 is not None and sma10 > sma20 > sma50:
        return "SMA10 > SMA20 > SMA50: all moving averages are in bullish alignment, supporting a positive short-term trend."
    if sma10 > sma20:
        return "The short-term moving average (SMA10) is above the medium-term average (SMA20), indicating recent bullish momentum."
    if sma10 < sma20:
        return "The short-term moving average (SMA10) has crossed below the medium-term average (SMA20), indicating recent bearish pressure."
    return "The short and medium-term moving averages are converging — no clear directional bias from trend indicators."


def _macd_reason(macd: float | None) -> str:
    if macd is None:
        return "MACD data was unavailable."
    if macd > 0:
        return f"MACD is positive ({macd:.4f}), confirming bullish momentum in the short-term trend."
    return f"MACD is negative ({macd:.4f}), indicating bearish momentum that weighs against a bullish position."


def _volatility_reason(volatility: float | None) -> str:
    if volatility is None:
        return "Volatility data was unavailable."
    pct = volatility * 100
    if volatility < 0.015:
        return f"Daily volatility is low ({pct:.2f}%), which reduces uncertainty in the recommendation."
    if volatility > 0.035:
        return f"Daily volatility is elevated ({pct:.2f}%), increasing recommendation uncertainty and risk."
    return f"Daily volatility is moderate ({pct:.2f}%), consistent with balanced short-term market conditions."


def _momentum_reason(momentum: float | None) -> str:
    if momentum is None:
        return "Momentum data was unavailable."
    pct = momentum * 100
    if momentum > 0:
        return f"5-day price momentum is positive ({pct:.2f}%), supporting a short-term upward bias."
    return f"5-day price momentum is negative ({pct:.2f}%), adding bearish pressure to the short-term outlook."


def build_explanation(
    label: str,
    probability_scores: dict[str, float],
    indicators: dict[str, float | None],
) -> dict:
    """
    Generate the full explanation payload for a recommendation.

    Parameters
    ----------
    label             : "BUY" | "HOLD" | "SELL"
    probability_scores: {"BUY": float, "HOLD": float, "SELL": float}
    indicators        : dict with rsi_14, macd, sma_10, sma_20, sma_50,
                        rolling_volatility, momentum_5d

    Returns
    -------
    {
        "headline": str,
        "reasons": [str, ...],          # 4–5 items
        "decisionTrace": [{...}, ...],  # step-by-step
        "riskNote": str,
    }
    """
    rsi = safe_float(indicators.get("rsi_14"))
    macd = safe_float(indicators.get("macd"))
    sma10 = safe_float(indicators.get("sma_10"))
    sma20 = safe_float(indicators.get("sma_20"))
    sma50 = safe_float(indicators.get("sma_50"))
    vol = safe_float(indicators.get("rolling_volatility"))
    momentum = safe_float(indicators.get("momentum_5d"))

    buy_p = probability_scores.get("BUY", 0)
    hold_p = probability_scores.get("HOLD", 0)
    sell_p = probability_scores.get("SELL", 0)

    reasons = [
        _rsi_reason(rsi),
        _ma_reason(sma10, sma20, sma50),
        _macd_reason(macd),
        _volatility_reason(vol),
        _momentum_reason(momentum),
    ]

    # Decision trace — pipeline walkthrough
    decision_trace = [
        {
            "step": 1,
            "phase": "data",
            "label": "Data ingestion",
            "detail": "Daily OHLCV data downloaded via yfinance; cleaned and sorted chronologically.",
            "outcome": "pass",
        },
        {
            "step": 2,
            "phase": "signal",
            "label": "Feature engineering",
            "detail": f"16 technical indicators computed: RSI={rsi:.1f}, MACD={macd:.4f}, SMA10={sma10:.2f}, SMA20={sma20:.2f}."
            if all(v is not None for v in [rsi, macd, sma10, sma20])
            else "16 technical indicators computed from OHLCV data.",
            "outcome": "pass",
        },
        {
            "step": 3,
            "phase": "signal",
            "label": "XGBoost inference",
            "detail": (
                f"Model predicted class probabilities — "
                f"BUY: {buy_p:.2f}, HOLD: {hold_p:.2f}, SELL: {sell_p:.2f}."
            ),
            "outcome": "pass",
        },
        {
            "step": 4,
            "phase": "rule",
            "label": "Trend confirmation",
            "detail": (
                "SMA10 > SMA20: bullish trend confirmed."
                if (sma10 or 0) > (sma20 or 1)
                else "SMA10 ≤ SMA20: bullish trend not confirmed."
            ),
            "outcome": "pass" if (sma10 or 0) > (sma20 or 1) else "neutral",
        },
        {
            "step": 5,
            "phase": "rule",
            "label": "Volatility filter",
            "detail": (
                f"Daily volatility ({(vol or 0):.4f}) is within acceptable threshold — signal not suppressed."
                if (vol or 0) <= 0.035
                else f"Daily volatility ({(vol or 0):.4f}) exceeds threshold (0.035) — volatility filter engaged."
            ),
            "outcome": "pass" if (vol or 0) <= 0.035 else "blocked",
        },
        {
            "step": 6,
            "phase": "aggregate",
            "label": "Hybrid recommendation",
            "detail": f"Final output: {label} with confidence {max(buy_p, hold_p, sell_p):.0%}.",
            "outcome": "pass",
        },
    ]

    headlines = {
        "BUY": "Bullish short-horizon signal supported by model probability and technical trend confirmation",
        "SELL": "Bearish short-horizon signal supported by model probability and moving average alignment",
        "HOLD": "Neutral signal — insufficient directional confidence or elevated risk for an active recommendation",
    }

    risk_notes = {
        "BUY": "Moderate short-term volatility remains present; this recommendation does not constitute financial advice.",
        "SELL": "Realising a bearish position carries downside risk if the trend reverses; treat as decision support only.",
        "HOLD": "A HOLD does not imply the asset is risk-free — market conditions remain uncertain.",
    }

    # Attempt GPT-4o enriched explanation — fall back to rule-based if unavailable
    llm = _llm_explanation(label, probability_scores, indicators)

    return {
        "headline": llm["headline"] if llm else headlines.get(label, "Analysis complete"),
        "reasons": llm["reasons"] if llm else reasons,
        "decisionTrace": decision_trace,
        "riskNote": llm.get("riskNote", risk_notes.get(label, "")) if llm else risk_notes.get(label, ""),
    }
