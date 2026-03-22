import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Lightbulb,
  AlertTriangle,
  ArrowRightLeft,
  Activity,
  Shield,
  Database,
  GitBranch,
  BarChart2,
  MessageSquare,
  CheckCircle2,
  Info,
  Brain,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DecisionTrace } from "@/components/DecisionTrace";
import { ExplanationPanel } from "@/components/ExplanationPanel";
import { IndicatorCard } from "@/components/IndicatorCard";
import { PageHeader } from "@/components/PageHeader";
import { RecommendationBadge } from "@/components/RecommendationBadge";
import explanationCases from "@/data/explanationCases.json";
import type { ExplanationCase, Signal } from "@/types";

const cases = explanationCases as ExplanationCase[];

const PIPELINE_STEPS = [
  {
    phase: "data",
    icon: Database,
    label: "Data Ingestion",
    color: "text-blue-600",
    bg: "bg-blue-50 border-blue-200",
    description:
      "Raw OHLCV price data loaded for the selected asset and timeframe.",
  },
  {
    phase: "signal",
    icon: Activity,
    label: "Indicator Computation",
    color: "text-purple-600",
    bg: "bg-purple-50 border-purple-200",
    description:
      "MA (20/50), RSI (14), MACD, and Momentum computed from the price series.",
  },
  {
    phase: "rule",
    icon: GitBranch,
    label: "Rule Matching",
    color: "text-amber-600",
    bg: "bg-amber-50 border-amber-200",
    description:
      "Indicator values checked against defined BUY / HOLD / SELL decision rules.",
  },
  {
    phase: "aggregate",
    icon: BarChart2,
    label: "Confidence Scoring",
    color: "text-primary",
    bg: "bg-accent border-accent-foreground/20",
    description:
      "Signal strength aggregated; confidence percentage and risk level calculated.",
  },
  {
    phase: "explain",
    icon: MessageSquare,
    label: "Explanation Output",
    color: "text-indigo-600",
    bg: "bg-indigo-50 border-indigo-200",
    description:
      "Natural-language reasons generated and presented to the user alongside the recommendation.",
  },
];

const RULES = [
  {
    id: "ma-crossover",
    name: "Moving Average Crossover",
    icon: ArrowRightLeft,
    description:
      "Primary trend-direction signal using two exponential moving averages",
    details: [
      "Short-term MA (20 periods) tracks recent price momentum",
      "Long-term MA (50 periods) represents the prevailing trend",
      "BUY: Short MA crosses above Long MA — bullish crossover",
      "SELL: Short MA crosses below Long MA — bearish crossover",
      "HOLD: MAs are converging but no crossover has occurred yet",
    ],
    ruleText:
      "IF short_MA > long_MA THEN BUY | IF short_MA < long_MA THEN SELL | ELSE HOLD",
  },
  {
    id: "rsi-filter",
    name: "RSI Momentum Filter",
    icon: Activity,
    description:
      "Secondary filter that prevents entries at extreme price levels",
    details: [
      "RSI measures momentum on a 0–100 scale over 14 periods",
      "RSI > 70: Overbought — BUY signals suppressed, SELL more likely",
      "RSI < 30: Oversold — SELL signals suppressed, BUY more likely",
      "RSI 40–60: Neutral zone, good for trend-following entries",
      "Prevents buying at peaks or selling at troughs",
    ],
    ruleText: "IF BUY AND rsi > 70 THEN HOLD | IF SELL AND rsi < 30 THEN HOLD",
  },
  {
    id: "stop-loss",
    name: "Stop-Loss Rule (Optional)",
    icon: Shield,
    description: "Risk management component to limit maximum loss per trade",
    details: [
      "Triggers an exit when loss exceeds a configurable threshold",
      "Default: 5% below the entry price for long positions",
      "Prevents large drawdowns during sudden market reversals",
      "Can be toggled on or off in the analysis settings",
      "Not guaranteed in fast-moving markets due to slippage",
    ],
    ruleText:
      "IF position_loss > stop_loss_threshold THEN SELL (exit position)",
  },
];

const INDICATOR_MAP = [
  {
    indicator: "Short MA (20)",
    rule: "MA Crossover",
    contribution: "bullish",
    reason: "Short MA above long MA → upward trend",
  },
  {
    indicator: "Long MA (50)",
    rule: "MA Crossover",
    contribution: "bearish",
    reason: "Long MA above short MA → downward trend",
  },
  {
    indicator: "RSI (14)",
    rule: "RSI Filter",
    contribution: "neutral",
    reason: "RSI in 40–60 → no extremes detected",
  },
  {
    indicator: "MACD",
    rule: "Momentum",
    contribution: "bullish",
    reason: "Positive histogram → bullish momentum confirmed",
  },
  {
    indicator: "Momentum (10)",
    rule: "Trend Confirmation",
    contribution: "bullish",
    reason: "Positive momentum over 10 periods",
  },
  {
    indicator: "Volatility (30d)",
    rule: "Risk Assessment",
    contribution: "neutral",
    reason: "Used to compute risk level and caution note",
  },
];

export default function Explainability() {
  const [selectedCase, setSelectedCase] = useState<Signal>("BUY");
  const activeCase = cases.find((c) => c.signal === selectedCase) ?? cases[0];

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-5xl px-4 py-6">
        <PageHeader
          title="How the System Makes Decisions"
          description="A transparent walkthrough of the decision pipeline — from raw price data to a natural-language recommendation. Every step is visible, no hidden logic."
          icon={Lightbulb}
          badge="Explainability"
        />

        {/* ── Why explainability matters ────────────────────────────────── */}
        <Card className="mb-8 border-indigo-200 bg-indigo-50/50 animate-fade-in">
          <CardContent className="p-5">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100">
                <Brain className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <p className="mb-1 font-semibold text-foreground">
                  Explainable AI Approach
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Unlike black-box machine learning models, this system uses{" "}
                  <strong className="text-foreground">
                    interpretable rule-based reasoning
                  </strong>
                  . Every recommendation is the direct result of a transparent
                  pipeline that any user can follow step by step. There are no
                  hidden weights or unexplained correlations — only clearly
                  defined indicator thresholds and decision rules.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Decision pipeline ────────────────────────────────────────── */}
        <div className="mb-8">
          <h2 className="mb-1 text-xl font-semibold text-foreground">
            Decision Pipeline
          </h2>
          <p className="mb-5 text-sm text-muted-foreground">
            The five phases every recommendation passes through — in order
          </p>

          {/* Visual pipeline */}
          <div className="mb-6 flex flex-wrap items-center gap-1.5">
            {PIPELINE_STEPS.map((step, i) => (
              <div
                key={step.phase}
                className="flex flex-wrap items-center gap-1.5"
              >
                <div
                  className={cn(
                    "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium",
                    step.bg,
                  )}
                >
                  <step.icon className={cn("h-3.5 w-3.5", step.color)} />
                  <span className={step.color}>{step.label}</span>
                </div>
                {i < PIPELINE_STEPS.length - 1 && (
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                )}
              </div>
            ))}
          </div>

          {/* Pipeline cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {PIPELINE_STEPS.map((step, i) => (
              <div
                key={step.phase}
                className={cn("rounded-lg border p-3 animate-fade-in", step.bg)}
                style={{ animationDelay: `${0.06 * i}s` }}
              >
                <step.icon className={cn("mb-2 h-5 w-5", step.color)} />
                <p className={cn("mb-1 text-xs font-semibold", step.color)}>
                  {step.label}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <Separator className="mb-8" />

        {/* ── Live decision trace example ───────────────────────────────── */}
        <div className="mb-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                Decision Trace Example
              </h2>
              <p className="text-sm text-muted-foreground">
                Step-by-step trace showing how a {selectedCase} recommendation
                was reached
              </p>
            </div>
            <div className="flex gap-2">
              {(["BUY", "SELL", "HOLD"] as Signal[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedCase(s)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                    selectedCase === s
                      ? s === "BUY"
                        ? "bg-signal-buy-bg text-signal-buy border-signal-buy/40"
                        : s === "SELL"
                          ? "bg-signal-sell-bg text-signal-sell border-signal-sell/40"
                          : "bg-signal-hold-bg text-signal-hold border-signal-hold/40"
                      : "border-border text-muted-foreground hover:border-muted-foreground",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <Card className="border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <RecommendationBadge signal={activeCase.signal} size="sm" />
                  <span className="text-sm font-medium text-muted-foreground">
                    {activeCase.asset} · {activeCase.date}
                  </span>
                </div>
                <CardDescription className="text-xs">
                  Trace through each decision phase
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DecisionTrace steps={activeCase.traceSteps} />
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm text-foreground">
                    Explanation Output
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Reasons shown to the user after the trace
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ExplanationPanel reasons={activeCase.reasons} title="" />
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm text-foreground">
                    Indicator Snapshot
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-2">
                    {activeCase.indicators.slice(0, 4).map((ind) => (
                      <IndicatorCard
                        key={ind.id}
                        indicator={ind}
                        className="text-xs"
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        <Separator className="mb-8" />

        {/* ── Indicator → Reason mapping ────────────────────────────────── */}
        <div className="mb-8">
          <h2 className="mb-1 text-xl font-semibold text-foreground">
            Indicator → Reason Mapping
          </h2>
          <p className="mb-5 text-sm text-muted-foreground">
            How each indicator feeds into the decision logic and the explanation
            shown to users
          </p>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">
                    Indicator
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">
                    Decision Rule
                  </th>
                  <th className="hidden px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:table-cell">
                    Contribution
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">
                    Reason Generated
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {INDICATOR_MAP.map((row, i) => (
                  <tr key={i} className="hover:bg-muted/20">
                    <td className="px-4 py-2.5 font-mono text-xs font-medium text-foreground">
                      {row.indicator}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {row.rule}
                    </td>
                    <td className="hidden px-4 py-2.5 sm:table-cell">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          {
                            "bg-signal-buy-bg text-signal-buy":
                              row.contribution === "bullish",
                            "bg-signal-sell-bg text-signal-sell":
                              row.contribution === "bearish",
                            "bg-signal-hold-bg text-signal-hold":
                              row.contribution === "neutral",
                          },
                        )}
                      >
                        {row.contribution}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {row.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Separator className="mb-8" />

        {/* ── Decision Rule breakdown ───────────────────────────────────── */}
        <div className="mb-8">
          <h2 className="mb-1 text-xl font-semibold text-foreground">
            Decision Rules
          </h2>
          <p className="mb-5 text-sm text-muted-foreground">
            The explicit rules that map indicator values to a recommendation
            signal
          </p>
          <Accordion type="single" collapsible className="space-y-2">
            {RULES.map((rule, index) => (
              <AccordionItem
                key={rule.id}
                value={rule.id}
                className="rounded-lg border border-border px-4 animate-fade-in"
                style={{ animationDelay: `${0.1 * index}s` }}
              >
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex items-center gap-3 text-left">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent">
                      <rule.icon className="h-4 w-4 text-accent-foreground" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">
                        {rule.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {rule.description}
                      </p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <ul className="mb-4 ml-12 space-y-1.5">
                    {rule.details.map((detail, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-sm text-muted-foreground"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                  <div className="ml-12 rounded-md bg-muted/50 px-3 py-2 font-mono text-xs text-foreground">
                    {rule.ruleText}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        {/* ── Confidence & risk methodology ─────────────────────────────── */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <Card className="border-border animate-fade-in">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm text-foreground">
                  How Confidence is Calculated
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>Confidence is a weighted aggregation of three factors:</p>
              <ul className="space-y-1">
                {[
                  "MA gap strength — how far the short MA is from the long MA (0–40%)",
                  "RSI neutrality — how far RSI is from the overbought/oversold thresholds (0–35%)",
                  "Volume confirmation — whether volume supports the signal (0–25%)",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-2 italic">
                A higher confidence score means the indicators are in stronger
                agreement. Below 60% the system defaults to HOLD.
              </p>
            </CardContent>
          </Card>

          <Card
            className="border-border animate-fade-in"
            style={{ animationDelay: "0.1s" }}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-signal-hold" />
                <CardTitle className="text-sm text-foreground">
                  How Risk Level is Assigned
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                Risk level (Low / Medium / High) is derived from three metrics:
              </p>
              <ul className="space-y-1">
                {[
                  "30-day annualised volatility of the asset's closing prices",
                  "Historical maximum drawdown over the test period",
                  "Sharpe ratio (return per unit of risk)",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal-hold" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-2 italic">
                The risk panel always includes a plain-language caution note so
                users understand what the risk level means for their specific
                situation.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* ── Limitations ──────────────────────────────────────────────── */}
        <Card className="border-signal-hold/30 bg-signal-hold-bg/40 animate-fade-in">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm text-signal-hold">
              <AlertTriangle className="h-4 w-4" />
              Limitations and Honest Caveats
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {[
                "Technical indicators are lagging — they react to price, not predict it.",
                "Past patterns do not guarantee future results; markets change regime.",
                "The strategy was optimised on historical data and may not generalise.",
                "Transaction costs and slippage are simplified in the current model.",
                "Black-swan events (e.g. sudden news) can invalidate any technical signal.",
                "This prototype does not incorporate fundamental or macro-economic analysis.",
              ].map((point, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-xs text-muted-foreground"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal-hold" />
                  {point}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs font-semibold text-signal-hold">
              This prototype is for educational and academic purposes only.
              Never use for real trading decisions.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
