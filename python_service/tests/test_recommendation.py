"""
Tests for the hybrid recommendation and risk-assessment logic.

These tests verify the decision rules exhaustively without needing
a real model or internet connection.
"""

from __future__ import annotations

import pytest

from app.services.recommendation_service import assess_risk, generate_recommendation
from app.utils.constants import (
    BUY_PROB_THRESHOLD,
    HIGH_VOLATILITY_THRESHOLD,
    HOLD_UNCERTAINTY_FLOOR,
    MODERATE_VOLATILITY_THRESHOLD,
    SELL_PROB_THRESHOLD,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _probs(buy: float = 0.33, hold: float = 0.34, sell: float = 0.33) -> dict:
    return {"BUY": buy, "HOLD": hold, "SELL": sell}


def _indicators(
    volatility: float = 0.02,
    sma10: float = 105.0,
    sma20: float = 100.0,
    rsi14: float = 50.0,
    macd: float = 0.5,
    momentum_5d: float = 0.01,
) -> dict:
    return {
        "rollingVolatility": volatility,
        "sma10": sma10,
        "sma20": sma20,
        "rsi14": rsi14,
        "macd": macd,
        "momentum5d": momentum_5d,
    }


# ---------------------------------------------------------------------------
# generate_recommendation — uncertainty floor
# ---------------------------------------------------------------------------

class TestUncertaintyFloor:
    def test_equal_probs_returns_hold(self):
        """When max prob is at or below HOLD_UNCERTAINTY_FLOOR, return HOLD."""
        probs = _probs(buy=0.34, hold=0.33, sell=0.33)
        label, confidence, _ = generate_recommendation(probs, _indicators())
        assert label == "HOLD"

    def test_hold_is_forced_when_all_low(self):
        probs = _probs(buy=0.30, hold=0.40, sell=0.30)
        label, *_ = generate_recommendation(probs, _indicators())
        # max=0.40 ≤ 0.50 → HOLD forced
        assert label == "HOLD"


# ---------------------------------------------------------------------------
# generate_recommendation — high volatility override
# ---------------------------------------------------------------------------

class TestHighVolatilityOverride:
    def test_high_vol_forces_hold(self):
        """Even BUY-dominant probabilities must be overridden by high volatility."""
        probs = _probs(buy=0.70, hold=0.20, sell=0.10)
        indicators = _indicators(
            volatility=HIGH_VOLATILITY_THRESHOLD + 0.01,  # above threshold
            sma10=110.0,
            sma20=100.0,
        )
        label, *_ = generate_recommendation(probs, indicators)
        assert label == "HOLD"


# ---------------------------------------------------------------------------
# generate_recommendation — BUY path
# ---------------------------------------------------------------------------

class TestBuyPath:
    def test_strong_buy_prob_with_bullish_ma(self):
        probs = _probs(buy=BUY_PROB_THRESHOLD + 0.05, hold=0.20, sell=0.15)
        indicators = _indicators(
            volatility=MODERATE_VOLATILITY_THRESHOLD - 0.005,  # low vol
            sma10=105.0,  # sma10 > sma20 → bullish
            sma20=100.0,
        )
        label, *_ = generate_recommendation(probs, indicators)
        assert label == "BUY"

    def test_buy_confidence_is_buy_prob(self):
        buy_p = BUY_PROB_THRESHOLD + 0.10
        probs = _probs(buy=buy_p, hold=0.15, sell=0.10)
        indicators = _indicators(sma10=110.0, sma20=100.0,
                                  volatility=MODERATE_VOLATILITY_THRESHOLD - 0.005)
        _, confidence, _ = generate_recommendation(probs, indicators)
        assert abs(confidence - buy_p) < 1e-6


# ---------------------------------------------------------------------------
# generate_recommendation — SELL path
# ---------------------------------------------------------------------------

class TestSellPath:
    def test_strong_sell_prob_with_bearish_ma(self):
        probs = _probs(buy=0.10, hold=0.20, sell=SELL_PROB_THRESHOLD + 0.05)
        indicators = _indicators(
            volatility=MODERATE_VOLATILITY_THRESHOLD - 0.005,
            sma10=95.0,   # sma10 < sma20 → bearish
            sma20=100.0,
        )
        label, *_ = generate_recommendation(probs, indicators)
        assert label == "SELL"


# ---------------------------------------------------------------------------
# generate_recommendation — HOLD fallback
# ---------------------------------------------------------------------------

class TestHoldFallback:
    def test_hold_when_no_strong_signal(self):
        """Probs above floor but neither BUY nor SELL triggers."""
        probs = _probs(buy=0.55, hold=0.25, sell=0.20)
        # BUY prob below BUY_PROB_THRESHOLD (0.60): should fall through to HOLD
        assert BUY_PROB_THRESHOLD > 0.55, "Test assumption mismatch"
        indicators = _indicators()
        label, *_ = generate_recommendation(probs, indicators)
        assert label == "HOLD"

    def test_return_tuple_has_three_elements(self):
        probs = _probs()
        result = generate_recommendation(probs, _indicators())
        assert len(result) == 3


# ---------------------------------------------------------------------------
# assess_risk
# ---------------------------------------------------------------------------

class TestAssessRisk:
    def test_high_vol_returns_high_risk(self):
        risk = assess_risk(HIGH_VOLATILITY_THRESHOLD + 0.01, confidence=0.70)
        assert risk["level"] == "HIGH"

    def test_moderate_vol_returns_moderate(self):
        risk = assess_risk(MODERATE_VOLATILITY_THRESHOLD + 0.005, confidence=0.70)
        assert risk["level"] == "MODERATE"

    def test_low_vol_high_confidence_returns_low(self):
        risk = assess_risk(MODERATE_VOLATILITY_THRESHOLD - 0.005, confidence=0.75)
        assert risk["level"] == "LOW"

    def test_risk_dict_has_required_keys(self):
        risk = assess_risk(0.02, confidence=0.65)
        for key in ("level", "volatility", "caution"):
            assert key in risk, f"Missing key: {key}"

    def test_level_is_string(self):
        risk = assess_risk(0.025, confidence=0.65)
        assert isinstance(risk["level"], str)
