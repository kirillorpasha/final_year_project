"""
Full XGBoost training pipeline.

Orchestrates:
  1. Data download via yfinance (all 10 tickers)
  2. Feature engineering (16 technical indicators)
  3. Target labelling (BUY / HOLD / SELL using 5-day forward return)
  4. Time-based train/validation/test split (no data leakage)
  5. XGBClassifier with early stopping on validation log-loss
  6. Metric computation on val + test splits
  7. Historical outcome sampling (per-symbol, test period)
  8. SPY backtest (buy-and-hold comparison)
  9. Option: walk-forward evaluation
  10. Serialise model artifacts + metadata JSON
"""

from __future__ import annotations

import logging
import time
from datetime import date
from typing import Any

import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.preprocessing import LabelEncoder
from sklearn.utils.class_weight import compute_sample_weight

from app.evaluation.historical import aggregate_outcomes, compute_historical_outcomes
from app.evaluation.metrics import compute_metrics
from app.services.backtest_service import run_backtest
from app.services.data_service import download_all_assets, download_single
from app.services.feature_service import (
    FEATURE_COLUMNS,
    TARGET_COLUMN,
    add_target,
    build_training_dataset,
    compute_features,
)
from app.services.model_service import get_metadata, is_model_loaded, save_model
from app.training.walk_forward import run_walk_forward
from app.utils.constants import (
    ASSET_UNIVERSE,
    TRAIN_END_DATE,
    VAL_END_DATE,
    WALK_FORWARD_WINDOWS,
)

logger = logging.getLogger(__name__)

_XGB_PARAMS: dict[str, Any] = {
    "objective": "multi:softprob",
    "num_class": 3,
    "n_estimators": 500,
    "max_depth": 6,
    "learning_rate": 0.05,
    "subsample": 0.8,
    "colsample_bytree": 0.8,
    "min_child_weight": 5,
    "reg_alpha": 0.05,
    "reg_lambda": 1.0,
    "random_state": 42,
    "n_jobs": -1,
    "eval_metric": "mlogloss",
    "early_stopping_rounds": 50,
}


def _time_split(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Split combined labelled DataFrame into train / val / test by date."""
    train = df[df.index < TRAIN_END_DATE].dropna(
        subset=FEATURE_COLUMNS + [TARGET_COLUMN]
    )
    val = df[
        (df.index >= TRAIN_END_DATE) & (df.index < VAL_END_DATE)
    ].dropna(subset=FEATURE_COLUMNS + [TARGET_COLUMN])
    test = df[df.index >= VAL_END_DATE].dropna(
        subset=FEATURE_COLUMNS + [TARGET_COLUMN]
    )
    logger.info(
        f"Split sizes — train: {len(train)}, val: {len(val)}, test: {len(test)}"
    )
    return train, val, test


# ---------------------------------------------------------------------------
# Public entry-point
# ---------------------------------------------------------------------------


def run_training(force_retrain: bool = False) -> dict[str, Any]:
    """
    Full training pipeline.

    Parameters
    ----------
    force_retrain : When False and a model is already loaded, return early.

    Returns
    -------
    Dict compatible with TrainResponse schema.
    """
    if not force_retrain and is_model_loaded():
        meta = get_metadata()
        return {
            "modelVersion": meta.get("modelVersion", "unknown"),
            "trainingDate": meta.get("trainingDate", "unknown"),
            "metrics": meta.get("metrics", {}),
            "status": "already_trained",
        }

    logger.info("=== Financial Advisor Bot — model training started ===")
    t0 = time.time()

    # ------------------------------------------------------------------
    # 1. Download all assets
    # ------------------------------------------------------------------
    logger.info("Step 1/9 — downloading market data …")
    asset_dataframes = download_all_assets()
    if not asset_dataframes:
        raise RuntimeError("No data downloaded from yfinance.  Check internet/ticker list.")

    # ------------------------------------------------------------------
    # 2. Build combined training dataset (features + targets)
    # ------------------------------------------------------------------
    logger.info("Step 2/9 — engineering features and building combined dataset …")
    combined_df = build_training_dataset(asset_dataframes)
    logger.info(f"Combined dataset: {len(combined_df)} rows, {combined_df.shape[1]} cols")

    # ------------------------------------------------------------------
    # 3. Time-based split
    # ------------------------------------------------------------------
    logger.info("Step 3/9 — time-based train/val/test split …")
    train_df, val_df, test_df = _time_split(combined_df)

    X_train = train_df[FEATURE_COLUMNS]
    X_val = val_df[FEATURE_COLUMNS]
    X_test = test_df[FEATURE_COLUMNS]

    # ------------------------------------------------------------------
    # 4. Label encoding
    # ------------------------------------------------------------------
    label_encoder = LabelEncoder()
    label_encoder.fit(["BUY", "HOLD", "SELL"])  # alphabetical → classes_ = [BUY, HOLD, SELL]

    y_train = label_encoder.transform(train_df[TARGET_COLUMN])
    y_val = label_encoder.transform(val_df[TARGET_COLUMN])
    y_test_str = test_df[TARGET_COLUMN].values

    # ------------------------------------------------------------------
    # 5. Train XGBoost with balanced class weights
    # ------------------------------------------------------------------
    logger.info("Step 4/9 — training XGBClassifier (this may take a few minutes) …")

    # Compute per-sample weights so BUY/SELL are not drowned out by HOLD.
    # This is the primary fix for the HOLD-bias problem.
    sample_weights = compute_sample_weight(class_weight="balanced", y=y_train)

    # Log class distribution before training
    unique, counts = np.unique(y_train, return_counts=True)
    class_dist = dict(zip(label_encoder.inverse_transform(unique), counts.tolist()))
    logger.info(f"Train class distribution: {class_dist}")

    model = xgb.XGBClassifier(**_XGB_PARAMS)
    model.fit(
        X_train,
        y_train,
        sample_weight=sample_weights,
        eval_set=[(X_val, y_val)],
        verbose=False,
    )
    logger.info(
        f"Best iteration: {model.best_iteration}  "
        f"Best val log-loss: {model.best_score:.4f}"
    )

    # ------------------------------------------------------------------
    # 6. Compute metrics on val and test
    # ------------------------------------------------------------------
    logger.info("Step 5/9 — evaluating on validation and test sets …")
    y_val_pred = label_encoder.inverse_transform(model.predict(X_val))
    y_test_pred = label_encoder.inverse_transform(model.predict(X_test))

    val_metrics = compute_metrics(
        label_encoder.inverse_transform(y_val), y_val_pred
    )
    test_metrics = compute_metrics(y_test_str, y_test_pred)

    logger.info(
        f"Test — accuracy={test_metrics['accuracy']:.3f}  "
        f"f1={test_metrics['f1Score']:.3f}  "
        f"directionalMatch={test_metrics['directionalMatchRate']:.3f}"
    )

    # ------------------------------------------------------------------
    # 7. Historical outcomes (per-symbol, test period)
    # ------------------------------------------------------------------
    logger.info("Step 6/9 — computing historical outcomes on test period …")
    all_outcomes: list[dict] = []
    for symbol in ASSET_UNIVERSE:
        # Filter per-symbol using the 'symbol' column if present
        if "symbol" in test_df.columns:
            sym_test = test_df[test_df["symbol"] == symbol]
        else:
            sym_test = test_df
        if len(sym_test) < 10:
            continue
        outcomes = compute_historical_outcomes(sym_test, symbol=symbol)
        all_outcomes.extend(outcomes)
    outcome_stats = aggregate_outcomes(all_outcomes)

    # ------------------------------------------------------------------
    # 8. SPY backtest (test period)
    # ------------------------------------------------------------------
    logger.info("Step 7/9 — running backtesting.py on SPY test period …")
    backtest_results: dict[str, Any] = {}
    try:
        spy_raw = download_single("SPY", start=VAL_END_DATE)
        if spy_raw is not None and len(spy_raw) > 50:
            spy_features = compute_features(spy_raw)
            spy_test = spy_features[spy_features.index >= VAL_END_DATE].dropna(
                subset=FEATURE_COLUMNS
            )
            spy_proba = model.predict_proba(spy_test[FEATURE_COLUMNS])
            spy_labels = label_encoder.inverse_transform(
                np.argmax(spy_proba, axis=1)
            )
            spy_signals = pd.Series(spy_labels, index=spy_test.index, name="signal_label")
            backtest_results = run_backtest(spy_test, spy_signals)
            logger.info(
                f"SPY backtest — strategy={backtest_results.get('strategyReturn', 'N/A'):.2%}  "
                f"buyHold={backtest_results.get('buyHoldReturn', 'N/A'):.2%}"
            )
    except Exception as exc:
        logger.warning(f"Backtest failed (non-fatal): {exc}")

    # ------------------------------------------------------------------
    # 9. Walk-forward evaluation
    # ------------------------------------------------------------------
    logger.info("Step 8/9 — walk-forward evaluation (4 expanding windows) …")
    try:
        walk_forward_windows = run_walk_forward(combined_df)
    except Exception as exc:
        logger.warning(f"Walk-forward failed (non-fatal): {exc}")
        walk_forward_windows = []

    # ------------------------------------------------------------------
    # 10. Build metadata and persist artifacts
    # ------------------------------------------------------------------
    logger.info("Step 9/9 — serialising artifacts …")
    model_version = f"xgb-v{date.today():%Y%m%d}"
    training_date = date.today().isoformat()
    elapsed = round(time.time() - t0, 1)

    metadata: dict[str, Any] = {
        "modelVersion": model_version,
        "trainingDate": training_date,
        "trainingDurationSeconds": elapsed,
        "bestIteration": int(model.best_iteration),
        "assetUniverse": list(ASSET_UNIVERSE.keys()),
        "featureList": FEATURE_COLUMNS,
        "trainWindow": {"start": "2016-01-01", "end": TRAIN_END_DATE},
        "valWindow": {"start": TRAIN_END_DATE, "end": VAL_END_DATE},
        "testWindow": {"start": VAL_END_DATE, "end": "present"},
        "metrics": {
            "validation": val_metrics,
            "test": test_metrics,
        },
        "historicalOutcomes": all_outcomes[:50],  # cap payload size
        "outcomeStats": outcome_stats,
        "backtestResults": backtest_results,
        "walkForwardWindows": walk_forward_windows,
        "hyperparameters": {k: v for k, v in _XGB_PARAMS.items() if k != "early_stopping_rounds"},
    }

    save_model(model, label_encoder, metadata)
    logger.info(
        f"=== Training complete in {elapsed}s — model version: {model_version} ==="
    )

    return {
        "modelVersion": model_version,
        "trainingDate": training_date,
        "metrics": {"validation": val_metrics, "test": test_metrics},
        "status": "trained",
    }
