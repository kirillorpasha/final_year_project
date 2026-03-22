"""
Historical outcome evaluation module.

Simulates what would have happened if a user had followed the model's
recommendations on the test set, then compares the prediction direction
against the actual 5-day return.

This module produces the historicalOutcomes array included in the
evaluation summary — it does NOT require live market price lookups.
"""

from __future__ import annotations

import logging
from typing import Any

import numpy as np
import pandas as pd

from app.services.model_service import predict_dataset
from app.services.feature_service import compute_features, add_target
from app.utils.constants import FEATURE_COLUMNS, HORIZON_DAYS, TARGET_COLUMN

logger = logging.getLogger(__name__)

# Maximum number of historical outcome records to include in the summary.
MAX_OUTCOMES = 50


def compute_historical_outcomes(
    test_df: pd.DataFrame,
    symbol: str,
    horizon: int = HORIZON_DAYS,
) -> list[dict[str, Any]]:
    """
    Given a labelled test-set DataFrame (output of add_target()),
    run the model's predictions and compare against actual future returns.

    Parameters
    ----------
    test_df : DataFrame with FEATURE_COLUMNS + TARGET_COLUMN + 'future_return'
    symbol  : Asset ticker symbol (for display)
    horizon : Forward-return horizon (days)

    Returns
    -------
    List of outcome dicts:
        {date, symbol, recommendation, actualReturn5d, directionMatch, note}
    """
    if len(test_df) == 0:
        return []

    valid = test_df.dropna(subset=FEATURE_COLUMNS + ["future_return"]).copy()

    try:
        predicted_labels = predict_dataset(valid[FEATURE_COLUMNS])
    except Exception as exc:
        logger.warning(f"predict_dataset failed for {symbol}: {exc}")
        return []

    valid["predicted"] = predicted_labels
    valid["actual_return"] = valid["future_return"]

    outcomes: list[dict[str, Any]] = []
    # Sample evenly across the test period to keep the list manageable
    sample = valid.sample(n=min(MAX_OUTCOMES // 5, len(valid)), random_state=42).sort_index()

    for idx, row in sample.iterrows():
        pred = row["predicted"]
        actual_ret = float(row["actual_return"])

        # A BUY is directionally correct if actual 5-day return > 0
        # A SELL is directionally correct if actual 5-day return < 0
        # HOLD is treated as "neutral" — always counted as a match
        if pred == "BUY":
            match = actual_ret > 0
            note = "BUY was correct — price rose." if match else "BUY was incorrect — price fell."
        elif pred == "SELL":
            match = actual_ret < 0
            note = "SELL was correct — price fell." if match else "SELL was incorrect — price rose."
        else:
            match = True
            note = "HOLD — neutral position; no directional loss."

        outcomes.append(
            {
                "date": str(idx.date()),
                "symbol": symbol,
                "recommendation": pred,
                "actualReturn5d": round(actual_ret * 100, 2),
                "directionMatch": bool(match),
                "note": note,
            }
        )

    return outcomes


def aggregate_outcomes(all_outcomes: list[dict[str, Any]]) -> dict[str, Any]:
    """
    Compute summary statistics across all historical outcomes.
    """
    if not all_outcomes:
        return {"total": 0, "matched": 0, "directionalAccuracy": 0.0}

    total = len(all_outcomes)
    matched = sum(1 for o in all_outcomes if o["directionMatch"])
    directional = [o for o in all_outcomes if o["recommendation"] != "HOLD"]
    dir_acc = (
        sum(1 for o in directional if o["directionMatch"]) / len(directional)
        if directional
        else 0.0
    )

    return {
        "total": total,
        "matched": matched,
        "directionalAccuracy": round(dir_acc, 4),
    }
