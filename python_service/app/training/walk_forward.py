"""
Walk-forward (expanding window) evaluation.

Trains an XGBoost model on an expanding historical window and evaluates
on the subsequent year.  Produces per-window metrics to demonstrate
temporal stability of the approach, which is required for academic
credibility.

Windows (defined in constants.WALK_FORWARD_WINDOWS):
  Window 1: Train 2016–2019 → Test 2020
  Window 2: Train 2016–2020 → Test 2021
  Window 3: Train 2016–2021 → Test 2022
  Window 4: Train 2016–2022 → Test 2023
"""

from __future__ import annotations

import logging
from typing import Any

import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.preprocessing import LabelEncoder

from app.evaluation.metrics import compute_metrics
from app.services.feature_service import FEATURE_COLUMNS, TARGET_COLUMN
from app.utils.constants import WALK_FORWARD_WINDOWS

logger = logging.getLogger(__name__)

_XGB_PARAMS = {
    "objective": "multi:softprob",
    "num_class": 3,
    "n_estimators": 300,
    "max_depth": 5,
    "learning_rate": 0.05,
    "subsample": 0.8,
    "colsample_bytree": 0.8,
    "min_child_weight": 10,
    "reg_alpha": 0.1,
    "reg_lambda": 1.0,
    "random_state": 42,
    "n_jobs": -1,
    "eval_metric": "mlogloss",
}


def _train_window(
    df: pd.DataFrame,
    train_end: str,
    test_start: str,
    test_end: str,
) -> dict[str, Any] | None:
    train = df[df.index < train_end].dropna(subset=FEATURE_COLUMNS + [TARGET_COLUMN])
    test = df[(df.index >= test_start) & (df.index < test_end)].dropna(
        subset=FEATURE_COLUMNS + [TARGET_COLUMN]
    )

    if len(train) < 500 or len(test) < 50:
        logger.warning(
            f"Window {train_end}→{test_end}: insufficient data "
            f"(train={len(train)}, test={len(test)}). Skipping."
        )
        return None

    le = LabelEncoder()
    X_train = train[FEATURE_COLUMNS]
    y_train = le.fit_transform(train[TARGET_COLUMN])
    X_test = test[FEATURE_COLUMNS]
    y_test_str = test[TARGET_COLUMN].values

    model = xgb.XGBClassifier(**_XGB_PARAMS)
    model.fit(X_train, y_train, verbose=False)

    y_pred_idx = model.predict(X_test)
    y_pred_str = le.inverse_transform(y_pred_idx)

    metrics = compute_metrics(y_test_str, y_pred_str)
    return metrics


def run_walk_forward(df: pd.DataFrame) -> list[dict[str, Any]]:
    """
    Run expanding-window walk-forward evaluation.

    Parameters
    ----------
    df : Combined training DataFrame with DatetimeIndex,
         FEATURE_COLUMNS, and TARGET_COLUMN.

    Returns
    -------
    List of per-window result dicts with windowId, periods, and metrics.
    """
    results = []

    for window in WALK_FORWARD_WINDOWS:
        logger.info(
            f"Walk-forward window {window['id']}: "
            f"train→{window['train_end']}, test {window['test_start']}→{window['test_end']}"
        )
        metrics = _train_window(
            df,
            train_end=window["train_end"],
            test_start=window["test_start"],
            test_end=window["test_end"],
        )
        if metrics is None:
            continue

        results.append(
            {
                "windowId": window["id"],
                "trainPeriod": f"2016-01-01 → {window['train_end']}",
                "testPeriod": f"{window['test_start']} → {window['test_end']}",
                "accuracy": metrics["accuracy"],
                "f1Score": metrics["f1Score"],
                "directionalMatchRate": metrics["directionalMatchRate"],
                "classCounts": metrics["classCounts"],
            }
        )

    return results
