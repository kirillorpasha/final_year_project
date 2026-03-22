/**
 * History Service — real backend integration.
 *
 * GET    /api/history           [protected] → { records, pagination }
 * GET    /api/history?symbol=X  [protected] → { records, pagination }
 * GET    /api/history/:id       [protected] → Analysis document
 * DELETE /api/history/:id       [protected] → { deleted, id }
 *
 * The backend returns MongoDB Analysis documents; this service maps them
 * to the HistoryRecord shape expected by the frontend.
 */

import { http } from "@/lib/http";
import type { HistoryRecord, Signal, RiskLevel } from "@/types";

// ── Backend document shape (subset of MongoDB Analysis schema) ───────────────

interface BackendRecord {
  _id: string;
  assetSymbol: string;
  assetName: string;
  recommendationLabel: string;
  confidenceScore: number;
  riskLevel: string; // "LOW" | "MEDIUM" | "HIGH"
  generatedAt: string;
  createdAt: string;
  entryPrice?: number | null;
  horizonDays?: number;
}

const RISK_MAP: Record<string, RiskLevel> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

function mapRecord(doc: BackendRecord): HistoryRecord {
  return {
    id: doc._id,
    date: doc.generatedAt || doc.createdAt,
    assetId: doc.assetSymbol,
    assetName: doc.assetName,
    signal: doc.recommendationLabel as Signal,
    confidence: Math.round(doc.confidenceScore * 100),
    riskLevel: RISK_MAP[doc.riskLevel] ?? "Medium",
    entryPrice:
      doc.entryPrice != null ? `$${Number(doc.entryPrice).toFixed(2)}` : "N/A",
    status: "active",
  };
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Milliseconds in one trading day (approx). */
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Determine outcome from signal direction + price movement.
 * Only resolves after the horizon window (horizonDays business days) has passed.
 */
function computeOutcome(
  signal: Signal,
  entryRaw: number | null | undefined,
  currentPrice: number | null | undefined,
  createdAt: string,
  horizonDays: number,
): { outcome?: "profit" | "loss" | "neutral"; currentPrice?: string } {
  if (currentPrice == null || entryRaw == null) return {};

  const ageMs = Date.now() - new Date(createdAt).getTime();
  // Approximate: one calendar week ≈ 5 trading days
  const approxHorizonMs = horizonDays * 1.4 * MS_PER_DAY;
  const horizonPassed = ageMs >= approxHorizonMs;

  const formattedCurrent = `$${currentPrice.toFixed(2)}`;

  if (!horizonPassed) {
    // Show live price but no outcome yet
    return { currentPrice: formattedCurrent };
  }

  const change = (currentPrice - entryRaw) / entryRaw;
  let outcome: "profit" | "loss" | "neutral";
  if (signal === "HOLD") {
    outcome = "neutral";
  } else if (signal === "BUY") {
    outcome = change > 0.005 ? "profit" : change < -0.005 ? "loss" : "neutral";
  } else {
    // SELL — profit means price went down
    outcome = change < -0.005 ? "profit" : change > 0.005 ? "loss" : "neutral";
  }

  return { outcome, currentPrice: formattedCurrent };
}

// ── Service ──────────────────────────────────────────────────────────────────

export const historyService = {
  /** GET /api/history — fetch all records, then enrich with live prices */
  getAll: async (): Promise<HistoryRecord[]> => {
    const data = await http.get<{
      records: BackendRecord[];
      pagination: unknown;
    }>("/history?limit=100");

    const docs = data.records;
    const base = docs.map(mapRecord);

    if (docs.length === 0) return base;

    // Fetch live prices for all unique symbols in a single request
    const symbols = [...new Set(docs.map((d) => d.assetSymbol))];
    let prices: Record<string, number | null> = {};
    try {
      prices = await http.get<Record<string, number | null>>(
        `/prices?symbols=${symbols.join(",")}`,
      );
    } catch {
      // If price fetch fails, return records without enrichment
      return base;
    }

    return docs.map((doc, i) => {
      const current = prices[doc.assetSymbol] ?? null;
      const { outcome, currentPrice } = computeOutcome(
        doc.recommendationLabel as Signal,
        doc.entryPrice ?? null,
        current,
        doc.createdAt || doc.generatedAt,
        doc.horizonDays ?? 5,
      );
      return { ...base[i], currentPrice, outcome };
    });
  },

  /** GET /api/history?symbol=AAPL — fetch records for a specific asset */
  getByAsset: async (symbol: string): Promise<HistoryRecord[]> => {
    const data = await http.get<{
      records: BackendRecord[];
      pagination: unknown;
    }>(`/history?symbol=${encodeURIComponent(symbol)}&limit=100`);
    return data.records.map(mapRecord);
  },

  /** GET /api/history/:id */
  getById: async (id: string): Promise<HistoryRecord | null> => {
    try {
      const doc = await http.get<BackendRecord>(`/history/${id}`);
      return mapRecord(doc);
    } catch {
      return null;
    }
  },

  /** DELETE /api/history/:id */
  deleteById: async (id: string): Promise<void> => {
    await http.del(`/history/${id}`);
  },
};
