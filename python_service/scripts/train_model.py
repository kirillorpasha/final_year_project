"""
CLI script — train the XGBoost model.

Usage
-----
  cd python_service
  python scripts/train_model.py                 # train if no model exists
  python scripts/train_model.py --force         # always retrain
  python scripts/train_model.py --force --quiet # suppress verbose logging
"""

from __future__ import annotations

import argparse
import json
import logging
import sys
from pathlib import Path

# Add repo root to path so 'app' is importable without installing the package.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.training.trainer import run_training


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Train the Financial Advisor Bot XGBoost model.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Retrain even if a saved model already exists.",
    )
    parser.add_argument(
        "--quiet",
        action="store_true",
        help="Suppress verbose logging; only print final summary.",
    )
    return parser.parse_args()


def main() -> None:
    args = _parse_args()

    log_level = logging.WARNING if args.quiet else logging.INFO
    logging.basicConfig(
        level=log_level,
        format="%(asctime)s | %(levelname)-8s | %(name)s — %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    print("=" * 60)
    print("  Financial Advisor Bot — Model Training")
    print("=" * 60)

    try:
        result = run_training(force_retrain=args.force)
    except Exception as exc:
        print(f"\n[ERROR] Training failed: {exc}", file=sys.stderr)
        sys.exit(1)

    print("\n[DONE] Training complete:")
    print(json.dumps(result, indent=2, default=str))


if __name__ == "__main__":
    main()
