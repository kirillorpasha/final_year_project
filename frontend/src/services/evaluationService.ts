/**
 * Evaluation Service — real backend integration with static fallback.
 *
 * GET /api/evaluation/summary           (public) → ML model metrics
 * GET /api/evaluation/logic-tests       (public) → rule-based logic tests
 * GET /api/evaluation/historical-outcomes (public) → trade outcomes
 * GET /api/evaluation/objectives-mapping (public) → project objectives
 *
 * Static JSON files are used as fallback when the backend/Python service
 * is unavailable (e.g. during offline demo mode).
 */

import { http } from "@/lib/http";
import type {
  EvaluationResults,
  BacktestOverall,
  WalkForwardWindow,
} from "@/types";
import evaluationData from "@/data/evaluationResults.json";
import backtestData from "@/data/backtestOverall.json";
import windowsData from "@/data/walkForwardWindows.json";

export const evaluationService = {
  /**
   * GET /api/evaluation/summary — ML model performance metrics.
   * Falls back to static backtestOverall.json if unavailable.
   */
  getBacktestSummary: async (): Promise<BacktestOverall> => {
    try {
      const data = await http.get<Record<string, unknown>>(
        "/evaluation/summary",
      );
      // If the Python service returned backtest data, try to use it
      if (data && typeof data === "object") {
        const d = data as Record<string, unknown>;
        if (d.totalReturn || d.strategyReturn) {
          return d as unknown as BacktestOverall;
        }
      }
    } catch {
      // Python service or backend unavailable — use cached data
    }
    return backtestData as BacktestOverall;
  },

  /**
   * GET /api/evaluation/backtest/windows — walk-forward window results.
   * Falls back to static walkForwardWindows.json.
   */
  getWindows: async (): Promise<WalkForwardWindow[]> => {
    try {
      const data = await http.get<
        { windows?: WalkForwardWindow[] } | WalkForwardWindow[]
      >("/evaluation/summary");
      const w = Array.isArray(data)
        ? data
        : (data as Record<string, unknown>).windows;
      if (Array.isArray(w) && w.length > 0) return w as WalkForwardWindow[];
    } catch {
      // fall through
    }
    return windowsData as WalkForwardWindow[];
  },

  /**
   * Evaluation results: functional tests, recommendation tests, objectives.
   * Tries to merge backend logic-tests; falls back fully to static JSON.
   */
  getResults: async (): Promise<EvaluationResults> => {
    try {
      const [logicRes, objRes] = await Promise.allSettled([
        http.get<{ logicTests: unknown[] }>("/evaluation/logic-tests"),
        http.get<{ objectivesMapping: unknown[] }>(
          "/evaluation/objectives-mapping",
        ),
      ]);

      const base = evaluationData as EvaluationResults;

      return {
        ...base,
        // If we got logic tests from the backend, they take priority
        functionalTests:
          logicRes.status === "fulfilled" && logicRes.value?.logicTests
            ? (logicRes.value
                .logicTests as EvaluationResults["functionalTests"])
            : base.functionalTests,
      };
    } catch {
      return evaluationData as EvaluationResults;
    }
  },
};
