"""Pydantic v2 request / response schemas for the ML service API."""

from __future__ import annotations

from typing import Any
from pydantic import BaseModel, Field, field_validator


# ── Requests ──────────────────────────────────────────────────────────────────

class PredictRequest(BaseModel):
    symbol: str = Field(..., description="Ticker symbol, e.g. AAPL")
    horizonDays: int = Field(default=5, ge=1, le=30, alias="horizon_days")

    model_config = {"populate_by_name": True}

    @field_validator("symbol")
    @classmethod
    def symbol_upper(cls, v: str) -> str:
        return v.strip().upper()


class TrainRequest(BaseModel):
    forceRetrain: bool = Field(
        default=False,
        alias="force_retrain",
        description="If True, re-trains even if a saved model already exists",
    )

    model_config = {"populate_by_name": True}


# ── Sub-models ────────────────────────────────────────────────────────────────

class RecommendationOut(BaseModel):
    label: str
    confidence: float
    summary: str


class DecisionTraceStep(BaseModel):
    step: int
    phase: str
    label: str
    detail: str
    outcome: str


class ExplanationOut(BaseModel):
    headline: str
    reasons: list[str]
    decisionTrace: list[DecisionTraceStep]
    riskNote: str


class RiskOut(BaseModel):
    level: str
    volatility: str
    caution: str


class IndicatorsOut(BaseModel):
    rsi: float | None
    macd: float | None
    sma10: float | None
    sma20: float | None
    sma50: float | None
    volatility: float | None
    momentum: float | None


class ChartPoint(BaseModel):
    date: str
    close: float


class ModelMetadataOut(BaseModel):
    modelVersion: str
    horizonDays: int
    predictedClass: str
    probabilityScores: dict[str, float]


# ── Full prediction response ───────────────────────────────────────────────────

class PredictResponse(BaseModel):
    symbol: str
    assetName: str
    recommendationLabel: str
    confidenceScore: float
    explanationHeadline: str
    explanationReasons: list[str]
    decisionTrace: list[dict[str, Any]]
    riskLevel: str
    riskDetail: dict[str, Any]
    probabilityScores: dict[str, float]
    indicators: dict[str, Any]
    chartSeries: list[dict[str, Any]]
    modelMetadata: dict[str, Any]


# ── Training response ─────────────────────────────────────────────────────────

class TrainResponse(BaseModel):
    modelVersion: str
    trainingDate: str
    metrics: dict[str, Any]
    status: str


# ── Evaluation response ────────────────────────────────────────────────────────

class HistoricalOutcome(BaseModel):
    date: str
    symbol: str
    recommendation: str
    actualReturn5d: float
    directionMatch: bool
    note: str


class EvaluationSummaryResponse(BaseModel):
    modelVersion: str
    trainWindow: str
    testWindow: str
    metrics: dict[str, Any]
    walkForwardWindows: list[dict[str, Any]]
    historicalOutcomes: list[dict[str, Any]]
    backtestResults: dict[str, Any]
    dataIngestionNote: str
    updatedAt: str


# ── Model info response ────────────────────────────────────────────────────────

class ModelInfoResponse(BaseModel):
    modelVersion: str
    trainingDate: str
    assetUniverse: list[str]
    featureList: list[str]
    trainWindow: dict[str, Any]
    valWindow: dict[str, Any]
    testWindow: dict[str, Any]
    metrics: dict[str, Any]


# ── Health response ────────────────────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str
    modelLoaded: bool
