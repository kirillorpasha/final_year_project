"""
CLI script — run the SPY backtesting comparison standalone.

Requires a trained model (run train_model.py first).

Usage
-----
  cd python_service
  python scripts/run_backtest.py
  python scripts/run_backtest.py --symbol AAPL --start 2023-01-01
"""

from __future__ import annotations

import argparse
import json
import logging
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import numpy as np
import pandas as pd

from app.services.backtest_service import run_backtest
from app.services.data_service import download_single
from app.services.feature_service import FEATURE_COLUMNS, compute_features
from app.services.model_service import is_model_loaded, load_model, predict_dataset
from app.utils.constants import ASSET_UNIVERSE, VAL_END_DATE


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Run backtesting comparison for a single asset.",
    )
    parser.add_argument(
        "--symbol",
        default="SPY",
        help="Ticker symbol to backtest (default: SPY).",
    )
    parser.add_argument(
        "--start",
        default=VAL_END_DATE,
        help=f"Backtest start date ISO (default: {VAL_END_DATE}).",
    )
    return parser.parse_args()


def main() -> None:
    args = _parse_args()
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s | %(levelname)-8s | %(name)s — %(message)s",
    )
    logger = logging.getLogger(__name__)

    symbol = args.symbol.upper()
    if symbol not in ASSET_UNIVERSE and symbol != "SPY":
        print(f"[WARN] {symbol} is not in the known asset universe but continuing …")

    # Require trained model
    load_model()
    if not is_model_loaded():
        print("[ERROR] No trained model found.  Run train_model.py first.", file=sys.stderr)
        sys.exit(1)

    logger.info(f"Downloading {symbol} from {args.start} …")
    df_raw = download_single(symbol, start=args.start)
    if df_raw is None or len(df_raw) < 30:
        print(f"[ERROR] Insufficient data for {symbol}.", file=sys.stderr)
        sys.exit(1)

    logger.info("Engineering features …")
    df_feat = compute_features(df_raw)
    df_feat = df_feat[df_feat.index >= args.start].dropna(subset=FEATURE_COLUMNS)

    logger.info("Generating signals …")
    labels = predict_dataset(df_feat[FEATURE_COLUMNS])
    signal_series = pd.Series(labels, index=df_feat.index, name="signal_label")

    logger.info("Running backtesting.py …")
    try:
        results = run_backtest(df_feat, signal_series)
    except Exception as exc:
        print(f"[ERROR] Backtest failed: {exc}", file=sys.stderr)
        sys.exit(1)

    print("\n" + "=" * 60)
    print(f"  Backtest Results — {symbol}")
    print("=" * 60)
    print(json.dumps(results, indent=2, default=str))


if __name__ == "__main__":
    main()
