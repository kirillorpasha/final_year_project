/**
 * Core domain types for the Explainable Financial Advisor Bot.
 *
 * These interfaces are structured to support easy backend integration.
 * When migrating from mock services to a real Node/Express + Python analysis API,
 * only the service implementation files need to change — these types remain stable.
 */

// ---------------------------------------------------------------------------
// Primitive enums / union types
// ---------------------------------------------------------------------------

export type Signal = "BUY" | "HOLD" | "SELL";
export type RiskLevel = "Low" | "Medium" | "High";
export type IndicatorStatus = "bullish" | "bearish" | "neutral";
export type ContributionType = "positive" | "negative" | "neutral";
export type AnalysisStatus = "idle" | "loading" | "success" | "error";
export type TestResult = "pass" | "partial" | "fail";
export type ObjectiveStatus = "met" | "partial" | "pending";
export type TracePhase = "data" | "signal" | "rule" | "aggregate" | "explain";
export type RecordStatus = "active" | "closed" | "expired";
export type OutcomeType = "profit" | "loss" | "neutral";

// ---------------------------------------------------------------------------
// Asset
// ---------------------------------------------------------------------------

export interface Asset {
  id: string;
  name: string;
  label: string;
  sector: string;
  currentPrice: number;
  change24h: number;
  priceFormatted: string;
  description: string;
}

// ---------------------------------------------------------------------------
// Indicator
// ---------------------------------------------------------------------------

export interface IndicatorData {
  id: string;
  name: string;
  shortName: string;
  value: string;
  rawValue?: number;
  interpretation: string;
  status: IndicatorStatus;
}

// ---------------------------------------------------------------------------
// Risk
// ---------------------------------------------------------------------------

export interface RiskData {
  level: RiskLevel;
  volatility: string;
  maxDrawdown: string;
  sharpe: number;
  caution: string;
}

// ---------------------------------------------------------------------------
// Explanation
// ---------------------------------------------------------------------------

export interface ExplanationReason {
  indicator: string;
  value: string;
  interpretation: string;
  contribution: ContributionType;
}

// ---------------------------------------------------------------------------
// Recommendation result (returned by the analysis engine)
// ---------------------------------------------------------------------------

export interface RecommendationResult {
  signal: Signal;
  confidence: number;
  timestamp: string;
  assetId: string;
  assetName: string;
  timeframe: string;
  summary: string;
  explanation: string[];
  reasons: ExplanationReason[];
  risk: RiskData;
  indicators: IndicatorData[];
  /** Chart series returned by the ML service — last N closing prices */
  chartSeries?: Array<{ date: string; close: number }>;
}

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------

export interface HistoryRecord {
  id: string;
  date: string;
  assetId: string;
  assetName: string;
  signal: Signal;
  confidence: number;
  riskLevel: RiskLevel;
  entryPrice: string;
  currentPrice?: string;
  outcome?: OutcomeType;
  status: RecordStatus;
  notes?: string;
}

// ---------------------------------------------------------------------------
// Decision trace (used on Explainability page)
// ---------------------------------------------------------------------------

export interface DecisionTraceStep {
  step: number;
  phase: TracePhase;
  label: string;
  description: string;
  detail: string;
  triggered: boolean;
  value?: string;
}

export interface ExplanationCase {
  id: string;
  signal: Signal;
  asset: string;
  date: string;
  traceSteps: DecisionTraceStep[];
  reasons: ExplanationReason[];
  indicators: IndicatorData[];
}

// ---------------------------------------------------------------------------
// Evaluation
// ---------------------------------------------------------------------------

export interface FunctionalTest {
  id: string;
  category: string;
  description: string;
  expected: string;
  actual: string;
  result: TestResult;
  notes?: string;
}

export interface RecommendationTestCase {
  id: string;
  scenario: string;
  maCondition: string;
  rsiCondition: string;
  volumeCondition: string;
  expected: Signal;
  actual: Signal;
  passed: boolean;
}

export interface EvaluationObjective {
  id: string;
  objective: string;
  evidence: string;
  status: ObjectiveStatus;
  chapter: string;
}

export interface WalkForwardWindow {
  window: number;
  trainPeriod: string;
  testPeriod: string;
  strategyReturn: number;
  baselineReturn: number;
  maxDrawdown: number;
  trades: number;
}

export interface BacktestOverall {
  totalReturn: string;
  maxDrawdown: string;
  sharpeRatio: number;
  winRate: string;
  totalTrades: number;
  profitFactor: number;
  avgWin: string;
  avgLoss: string;
  bestTrade: string;
  worstTrade: string;
  avgHoldingPeriod: string;
  testPeriod: string;
}

export interface EvaluationResults {
  functionalTests: FunctionalTest[];
  recommendationTests: RecommendationTestCase[];
  objectives: EvaluationObjective[];
}

// ---------------------------------------------------------------------------
// Analysis request (sent to the analysis engine)
// ---------------------------------------------------------------------------

export interface AnalysisRequest {
  assetId: string;
  timeframe: string;
  riskProfile: RiskLevel;
  maEnabled: boolean;
  rsiEnabled: boolean;
  stopLossEnabled: boolean;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export interface User {
  id: string;
  fullName: string;
  email: string;
  joinedAt: string; // ISO string
  avatarInitials: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface AuthContextValue extends AuthState {
  login: (creds: LoginCredentials) => Promise<void>;
  register: (creds: RegisterCredentials) => Promise<void>;
  logout: () => void;
}
