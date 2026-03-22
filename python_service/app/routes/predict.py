"""Prediction / recommendation route."""

from __future__ import annotations

import logging

import numpy as np
from fastapi import APIRouter, HTTPException

from app.models.schemas import PredictRequest, PredictResponse
from app.services.data_service import download_single, get_chart_series
from app.services.explanation_service import build_explanation
from app.services.feature_service import FEATURE_COLUMNS, compute_features
from app.services.model_service import is_model_loaded, predict_proba
from app.services.recommendation_service import assess_risk, generate_recommendation
from app.utils.constants import ASSET_UNIVERSE, CHART_LOOKBACK_DAYS

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/predict", tags=["prediction"])


@router.post("", response_model=PredictResponse)
def predict(body: PredictRequest) -> PredictResponse:
    """
    Generate an explainable recommendation for a single asset.

    Steps
    -----
    1. Validate symbol is in the supported universe.
    2. Download recent OHLCV data via yfinance.
    3. Engineer all 16 features.
    4. Run XGBoost predict_proba.
    5. Apply hybrid recommendation logic.
    6. Build SHAP-style textual explanation + decision trace.
    7. Assess risk.
    8. Return full payload.
    """
    symbol = body.symbol.upper()
    if symbol not in ASSET_UNIVERSE:
        raise HTTPException(
            status_code=422,
            detail=f"Symbol '{symbol}' is not in the supported asset universe.",
        )

    if not is_model_loaded():
        raise HTTPException(
            status_code=503,
            detail="Model not yet trained.  Call POST /train first.",
        )

    # -- Download ----------------------------------------------------------------
    try:
        df_raw = download_single(symbol)
    except Exception as exc:
        logger.error(f"Data download failed for {symbol}: {exc}")
        raise HTTPException(status_code=503, detail=f"Data download error: {exc}")

    if df_raw is None or len(df_raw) < 60:
        raise HTTPException(
            status_code=503,
            detail=f"Insufficient market data for {symbol} (got {len(df_raw) if df_raw is not None else 0} rows).",
        )

    # -- Features ----------------------------------------------------------------
    try:
        df_feat = compute_features(df_raw)
    except Exception as exc:
        logger.error(f"Feature engineering failed for {symbol}: {exc}")
        raise HTTPException(status_code=500, detail=f"Feature engineering error: {exc}")

    latest = df_feat.dropna(subset=FEATURE_COLUMNS).iloc[-1]
    feature_row = latest[FEATURE_COLUMNS]

    # -- Inference ---------------------------------------------------------------
    try:
        prob_scores = predict_proba(feature_row)
    except Exception as exc:
        logger.error(f"Model inference failed for {symbol}: {exc}")
        raise HTTPException(status_code=500, detail=f"Inference error: {exc}")

    # -- Build indicator snapshot ------------------------------------------------
    # _ind: snake_case keys expected by explanation_service and recommendation_service
    _ind = {
        "rsi_14":             round(float(latest.get("rsi_14", 50.0)), 2),
        "macd":               round(float(latest.get("macd", 0.0)), 4),
        "sma_10":             round(float(latest.get("sma_10", 0.0)), 2),
        "sma_20":             round(float(latest.get("sma_20", 0.0)), 2),
        "sma_50":             round(float(latest.get("sma_50", 0.0)), 2),
        "rolling_volatility": round(float(latest.get("rolling_volatility", 0.02)), 4),
        "momentum_5d":        round(float(latest.get("momentum_5d", 0.0)), 4),
    }
    # indicators: camelCase keys for the API response (Node controller + React)
    indicators = {
        "rsi14":             _ind["rsi_14"],
        "macd":              _ind["macd"],
        "sma10":             _ind["sma_10"],
        "sma20":             _ind["sma_20"],
        "sma50":             _ind["sma_50"],
        "ema12":             round(float(latest.get("ema_12", 0.0)), 2),
        "ema26":             round(float(latest.get("ema_26", 0.0)), 2),
        "bollingerPosition": round(float(latest.get("bollinger_position", 0.5)), 4),
        "rollingVolatility": _ind["rolling_volatility"],
        "momentum5d":        _ind["momentum_5d"],
        "volumeChange":      round(float(latest.get("volume_change", 0.0)), 4),
        "dailyReturn":       round(float(latest.get("daily_return", 0.0)), 4),
    }

    # -- Risk portfolio metrics (90-day rolling window) --------------------------
    _closes = df_raw["Close"].dropna().values[-90:]
    if len(_closes) > 5:
        _rets = np.diff(_closes) / _closes[:-1]
        _mean_r, _std_r = float(np.mean(_rets)), float(np.std(_rets))
        _sharpe = round((_mean_r / _std_r) * np.sqrt(252), 2) if _std_r > 0 else 0.0
        _cum = np.cumprod(1 + _rets)
        _roll_max = np.maximum.accumulate(_cum)
        _max_dd = round(float(np.min((_cum - _roll_max) / _roll_max)) * 100, 2)
    else:
        _sharpe, _max_dd = 0.0, 0.0

    # -- Recommendation + risk ---------------------------------------------------
    label, confidence, summary = generate_recommendation(prob_scores, _ind)
    risk = assess_risk(_ind["rolling_volatility"], confidence)
    risk["maxDrawdown"] = f"{_max_dd:.2f}%"
    risk["sharpe"] = _sharpe

    # -- Explanation -------------------------------------------------------------
    explanation = build_explanation(label, prob_scores, _ind)

    # -- Chart series ------------------------------------------------------------
    chart_series = get_chart_series(df_raw, n=CHART_LOOKBACK_DAYS)

    # -- Assemble response -------------------------------------------------------
    asset_name = ASSET_UNIVERSE.get(symbol, symbol)

    return PredictResponse(
        symbol=symbol,
        assetName=asset_name,
        recommendationLabel=label,
        confidenceScore=round(confidence, 4),
        explanationHeadline=explanation["headline"],
        explanationReasons=explanation["reasons"],
        decisionTrace=explanation["decisionTrace"],
        riskLevel=risk["level"],
        riskDetail=risk,
        probabilityScores=prob_scores,
        indicators=indicators,
        chartSeries=chart_series,
        modelMetadata={
            "horizonDays": body.horizonDays,
        },
    )
