/**
 * Analysis Service — real backend integration.
 *
 * POST /api/analysis/request  [protected]  → { analysisId, asset, recommendation, explanation, risk, indicators, chartSeries, generatedAt, modelMetadata }
 * GET  /api/analysis/result/:id [protected] → Analysis document
 */

import { http } from "@/lib/http";
import type {
  AnalysisRequest,
  RecommendationResult,
  Signal,
  ContributionType,
  RiskLevel,
  IndicatorData,
  IndicatorStatus,
} from "@/types";

// ── Backend response shapes ──────────────────────────────────────────────────

interface BackendAnalysis {
  analysisId: string;
  asset: { symbol: string; name: string };
  recommendation: { label: string; confidence: number; summary: string };
  explanation: {
    headline: string;
    reasons: string[];
    decisionTrace: unknown[];
  };
  risk: {
    level: string;
    volatility: string;
    caution: string;
    maxDrawdown?: string;
    sharpe?: number;
  };
  indicators: Record<string, number>;
  chartSeries: Array<{ date: string; close: number }>;
  generatedAt: string;
  modelMetadata: Record<string, unknown>;
}

// ── Indicator mapping ────────────────────────────────────────────────────────

const INDICATOR_DEFS: Array<{
  key: string;
  name: string;
  shortName: string;
  format: (v: number) => string;
  status: (v: number) => IndicatorStatus;
  interpret: (v: number) => string;
}> = [
  {
    key: "rsi14",
    name: "RSI (14)",
    shortName: "RSI",
    format: (v) => v.toFixed(1),
    status: (v) => (v > 70 ? "bearish" : v < 30 ? "bullish" : "neutral"),
    interpret: (v) =>
      v > 70
        ? "Overbought — pullback possible"
        : v < 30
          ? "Oversold — bounce potential"
          : "Neutral zone (30–70)",
  },
  {
    key: "macd",
    name: "MACD",
    shortName: "MACD",
    format: (v) => v.toFixed(4),
    status: (v) => (v > 0 ? "bullish" : v < 0 ? "bearish" : "neutral"),
    interpret: (v) =>
      v > 0 ? "Positive momentum signal" : "Negative momentum signal",
  },
  {
    key: "sma10",
    name: "SMA 10",
    shortName: "SMA10",
    format: (v) => `$${v.toFixed(2)}`,
    status: (_v) => "neutral",
    interpret: (_v) => "Short-term simple moving average",
  },
  {
    key: "sma20",
    name: "SMA 20",
    shortName: "SMA20",
    format: (v) => `$${v.toFixed(2)}`,
    status: (_v) => "neutral",
    interpret: (_v) => "Medium-term simple moving average",
  },
  {
    key: "bollingerPosition",
    name: "Bollinger %B",
    shortName: "BB%",
    format: (v) => (v * 100).toFixed(1) + "%",
    status: (v) => (v > 0.8 ? "bearish" : v < 0.2 ? "bullish" : "neutral"),
    interpret: (v) =>
      v > 0.8
        ? "Near upper band — potentially overbought"
        : v < 0.2
          ? "Near lower band — potentially oversold"
          : "Within normal Bollinger band range",
  },
  {
    key: "rollingVolatility",
    name: "Volatility (30d)",
    shortName: "VOL",
    format: (v) => (v * 100).toFixed(2) + "%",
    status: (v) => (v > 0.035 ? "bearish" : v < 0.015 ? "bullish" : "neutral"),
    interpret: (v) =>
      v > 0.035
        ? "High volatility — caution advised"
        : v < 0.015
          ? "Low volatility — stable market"
          : "Moderate volatility",
  },
  {
    key: "momentum5d",
    name: "Momentum (5d)",
    shortName: "MOM5",
    format: (v) => (v * 100).toFixed(2) + "%",
    status: (v) => (v > 0.01 ? "bullish" : v < -0.01 ? "bearish" : "neutral"),
    interpret: (v) =>
      v > 0 ? "Positive 5-day price momentum" : "Negative 5-day price momentum",
  },
];

function mapIndicators(raw: Record<string, number>): IndicatorData[] {
  return INDICATOR_DEFS.filter(
    (d) => raw[d.key] !== undefined && raw[d.key] !== null,
  ).map((d) => ({
    id: d.key,
    name: d.name,
    shortName: d.shortName,
    value: d.format(raw[d.key]),
    rawValue: raw[d.key],
    interpretation: d.interpret(raw[d.key]),
    status: d.status(raw[d.key]),
  }));
}

// ── Response mapper ──────────────────────────────────────────────────────────

const RISK_LEVEL_MAP: Record<string, RiskLevel> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  Low: "Low",
  Medium: "Medium",
  High: "High",
};

function mapToResult(data: BackendAnalysis): RecommendationResult & {
  chartSeries: Array<{ date: string; close: number }>;
} {
  const signal = data.recommendation.label as Signal;
  const contribution: ContributionType =
    signal === "BUY" ? "positive" : signal === "SELL" ? "negative" : "neutral";
  const riskLevel: RiskLevel = RISK_LEVEL_MAP[data.risk.level] ?? "Medium";

  return {
    signal,
    // confidence comes as 0–1 from Python; multiply to 0–100 for the UI
    confidence: Math.round(data.recommendation.confidence * 100),
    timestamp: data.generatedAt,
    assetId: data.asset.symbol,
    assetName: data.asset.name,
    timeframe: "daily",
    summary: data.recommendation.summary,
    explanation: data.explanation.reasons,
    reasons: data.explanation.reasons.map((r, i) => ({
      indicator: `Factor ${i + 1}`,
      value: "",
      interpretation: r,
      contribution,
    })),
    risk: {
      level: riskLevel,
      volatility: data.risk.volatility,
      maxDrawdown: data.risk.maxDrawdown ?? "N/A",
      sharpe: data.risk.sharpe ?? 0,
      caution: data.risk.caution,
    },
    indicators: mapIndicators(data.indicators),
    chartSeries: data.chartSeries,
  };
}

// ── Service ──────────────────────────────────────────────────────────────────

export const analysisService = {
  /**
   * POST /api/analysis/request — run ML analysis for the selected asset.
   * Maps the backend response to the RecommendationResult shape used by the UI.
   */
  runAnalysis: async (
    request: AnalysisRequest,
  ): Promise<
    RecommendationResult & {
      chartSeries: Array<{ date: string; close: number }>;
    }
  > => {
    const data = await http.post<BackendAnalysis>("/analysis/request", {
      symbol: request.assetId,
      horizonDays: 5,
    });
    return mapToResult(data);
  },

  /**
   * GET /api/analysis/result/:id — fetch a previously saved analysis.
   */
  getById: async (
    id: string,
  ): Promise<
    | (RecommendationResult & {
        chartSeries: Array<{ date: string; close: number }>;
      })
    | null
  > => {
    try {
      const data = await http.get<BackendAnalysis>(`/analysis/result/${id}`);
      return mapToResult(data);
    } catch {
      return null;
    }
  },
};
