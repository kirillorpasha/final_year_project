"""
Evaluation aggregation service.

Reads the most-recent model metadata and computes / formats the data
required by the GET /evaluation/summary endpoint.  This includes:
  • Overall model metrics (accuracy, F1, confusion matrix, …)
  • Walk-forward window metrics
  • Historical outcome simulation (test-set directional accuracy)
  • Backtest results

All data originates from the training pipeline artefact, ensuring that
the evaluation page always reflects the actual trained model.
"""

from __future__ import annotations

import json
import logging
import os
from datetime import datetime, timezone
from typing import Any

from app.utils.constants import METADATA_PATH, MODEL_VERSION
from app.utils.helpers import utc_now_iso

logger = logging.getLogger(__name__)


def load_evaluation_summary() -> dict[str, Any]:
    """
    Return the evaluation summary payload built during the last training run.

    Raises
    ------
    FileNotFoundError if no model has been trained yet.
    """
    if not os.path.exists(METADATA_PATH):
        raise FileNotFoundError(
            "No model metadata found. Train the model first via POST /train."
        )

    with open(METADATA_PATH) as fh:
        meta = json.load(fh)

    # Pull historical outcomes from metadata if present; otherwise use empty list.
    historical_outcomes = meta.get("historicalOutcomes", [])
    walk_forward = meta.get("walkForwardWindows", [])
    backtest = meta.get("backtestResults", {})
    metrics = meta.get("metrics", {})

    # trainWindow / testWindow may be stored as a dict {start, end} by the
    # training pipeline — normalise to a human-readable string for the API.
    def _window_str(value, fallback: str) -> str:
        if isinstance(value, dict):
            return f"{value.get('start', '')} → {value.get('end', '')}"
        return str(value) if value else fallback

    return {
        "modelVersion": meta.get("modelVersion", MODEL_VERSION),
        "trainWindow": _window_str(meta.get("trainWindow"), "2016-01-01 → 2021-12-31"),
        "testWindow": _window_str(meta.get("testWindow"), "2023-01-01 → present"),
        "metrics": metrics,
        "walkForwardWindows": walk_forward,
        "historicalOutcomes": historical_outcomes,
        "backtestResults": backtest,
        "dataIngestionNote": (
            "Data downloaded from Yahoo Finance via yfinance for 10 US assets "
            "(AAPL, MSFT, NVDA, GOOGL, AMZN, META, TSLA, JPM, XOM, SPY) "
            f"from 2016-01-01 to present. Training date: {meta.get('trainingDate', 'N/A')}."
        ),
        "updatedAt": utc_now_iso(),
    }
