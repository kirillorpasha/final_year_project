"""
Central constants for the Explainable Financial Advisor Bot — Python ML service.
"""

ASSET_UNIVERSE: dict[str, str] = {
    "AAPL": "Apple Inc.",
    "MSFT": "Microsoft Corporation",
    "NVDA": "NVIDIA Corporation",
    "GOOGL": "Alphabet Inc.",
    "AMZN": "Amazon.com Inc.",
    "META": "Meta Platforms Inc.",
    "TSLA": "Tesla Inc.",
    "JPM": "JPMorgan Chase & Co.",
    "XOM": "Exxon Mobil Corporation",
    "SPY": "SPDR S&P 500 ETF Trust",
}

VALID_SYMBOLS = list(ASSET_UNIVERSE.keys())

# ── Data ──────────────────────────────────────────────────────────────────────

TRAINING_START_DATE = "2016-01-01"
HORIZON_DAYS = 5

# ── Target thresholds ─────────────────────────────────────────────────────────

BUY_RETURN_THRESHOLD = 0.015    # future 5-day return > +1.5% → BUY  (was 2%)
SELL_RETURN_THRESHOLD = -0.015  # future 5-day return < -1.5% → SELL (was -2%)

# ── Recommendation (hybrid logic) thresholds ──────────────────────────────────

BUY_PROB_THRESHOLD = 0.40
SELL_PROB_THRESHOLD = 0.40
HOLD_UNCERTAINTY_FLOOR = 0.35   # if max prob < this → HOLD regardless (3-class uniform = 0.333)

# ── Risk / volatility ─────────────────────────────────────────────────────────

HIGH_VOLATILITY_THRESHOLD = 0.055   # daily rolling std (raised: 3.5% was too tight for volatile names like TSLA/NVDA)
MODERATE_VOLATILITY_THRESHOLD = 0.018

# ── RSI thresholds ────────────────────────────────────────────────────────────

RSI_OVERBOUGHT = 70
RSI_OVERSOLD = 30

# ── Model ─────────────────────────────────────────────────────────────────────

MODEL_VERSION = "xgb-v1"
ARTIFACT_DIR = "artifacts"
MODEL_PATH = f"{ARTIFACT_DIR}/xgb_model.pkl"
LABEL_ENCODER_PATH = f"{ARTIFACT_DIR}/label_encoder.pkl"
METADATA_PATH = f"{ARTIFACT_DIR}/model_metadata.json"

# ── Features (order must be stable across training and inference) ─────────────

FEATURE_COLUMNS = [
    "daily_return",
    "return_5d",
    "return_10d",
    "sma_10",
    "sma_20",
    "sma_50",
    "ema_12",
    "ema_26",
    "macd",
    "rsi_14",
    "rolling_volatility",
    "bollinger_position",
    "volume_change",
    "momentum_5d",
    "distance_to_sma20",
    "distance_to_sma50",
]

TARGET_COLUMN = "target"

# ── Class labels ──────────────────────────────────────────────────────────────
# XGBoost uses integer class indices; label encoder maps these to strings.
CLASS_LABELS = {0: "BUY", 1: "HOLD", 2: "SELL"}
CLASS_INDICES = {"BUY": 0, "HOLD": 1, "SELL": 2}

# ── Train/val/test split dates ────────────────────────────────────────────────
# Strict temporal split — no shuffling.
TRAIN_END_DATE = "2022-01-01"      # Train: 2016 – end-2021
VAL_END_DATE = "2023-01-01"        # Val:   2022
# Test: 2023 – present

# ── Walk-forward windows ──────────────────────────────────────────────────────
# Each window: train on all data up to train_end, test on the next year.
WALK_FORWARD_WINDOWS = [
    {"id": 1, "train_end": "2020-01-01", "test_start": "2020-01-01", "test_end": "2021-01-01"},
    {"id": 2, "train_end": "2021-01-01", "test_start": "2021-01-01", "test_end": "2022-01-01"},
    {"id": 3, "train_end": "2022-01-01", "test_start": "2022-01-01", "test_end": "2023-01-01"},
    {"id": 4, "train_end": "2023-01-01", "test_start": "2023-01-01", "test_end": "2024-01-01"},
]

# ── Chart series ──────────────────────────────────────────────────────────────
CHART_LOOKBACK_DAYS = 90
