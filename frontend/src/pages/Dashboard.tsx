import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  RefreshCw,
  AlertTriangle,
  Clock,
  BookOpen,
  Activity,
  BarChart2,
  ChevronDown,
  ChevronUp,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PriceChart } from "@/components/PriceChart";
import { ExplanationPanel } from "@/components/ExplanationPanel";
import { RiskPanel } from "@/components/RiskPanel";
import { IndicatorCard } from "@/components/IndicatorCard";
import { HistoryTable } from "@/components/HistoryTable";
import { analysisService } from "@/services/analysisService";
import { historyService } from "@/services/historyService";
import { assetService } from "@/services/assetService";
import type {
  Asset,
  RecommendationResult,
  AnalysisStatus,
  RiskLevel,
  Signal,
  HistoryRecord,
} from "@/types";

type Settings = {
  assetId: string;
  timeframe: string;
  riskProfile: RiskLevel;
  maEnabled: boolean;
  rsiEnabled: boolean;
  stopLossEnabled: boolean;
};

function getSignalIcon(signal: Signal) {
  if (signal === "BUY") return <TrendingUp className="h-8 w-8" />;
  if (signal === "SELL") return <TrendingDown className="h-8 w-8" />;
  return <Minus className="h-8 w-8" />;
}

function getSignalBorderClass(signal: Signal) {
  if (signal === "BUY") return "border-signal-buy/40 bg-signal-buy-bg/30";
  if (signal === "SELL") return "border-signal-sell/40 bg-signal-sell-bg/30";
  return "border-signal-hold/40 bg-signal-hold-bg/30";
}

function getSignalCircleClass(signal: Signal) {
  if (signal === "BUY")
    return "bg-signal-buy-bg border-signal-buy/40 text-signal-buy";
  if (signal === "SELL")
    return "bg-signal-sell-bg border-signal-sell/40 text-signal-sell";
  return "bg-signal-hold-bg border-signal-hold/40 text-signal-hold";
}

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse rounded-lg bg-muted/60", className)} />
  );
}

export default function Dashboard() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [history, setHistory] = useState<HistoryRecord[]>([]);

  const [settings, setSettings] = useState<Settings>({
    assetId: "AAPL",
    timeframe: "daily",
    riskProfile: "Medium",
    maEnabled: true,
    rsiEnabled: true,
    stopLossEnabled: false,
  });

  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<
    | (RecommendationResult & {
        chartSeries?: Array<{ date: string; close: number }>;
      })
    | null
  >(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Load assets and history from the backend on mount
  useEffect(() => {
    assetService
      .getAll()
      .then(setAssets)
      .catch(() => {});
    historyService
      .getAll()
      .then(setHistory)
      .catch(() => {});
  }, []);

  // Refresh history after a successful analysis
  const refreshHistory = () => {
    historyService
      .getAll()
      .then(setHistory)
      .catch(() => {});
  };

  const selectedAsset = assets.find((a) => a.id === settings.assetId);

  const runAnalysis = async () => {
    setStatus("loading");
    try {
      const rec = await analysisService.runAnalysis(settings);
      setResult(rec);
      setStatus("success");
      refreshHistory();
    } catch (err) {
      console.error("Analysis failed:", err);
      setStatus("error");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-7xl px-4 py-6">
        {/* ── Page header ─────────────────────────────────────────────────── */}
        <div className="mb-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground md:text-3xl">
                Analysis Dashboard
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Select an asset, configure the analysis, and receive an
                explained recommendation.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          {/* ── Settings panel ──────────────────────────────────────────── */}
          <div className="space-y-4">
            <Card className="border-border animate-slide-in-left">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-foreground">
                  Analysis Settings
                </CardTitle>
                <CardDescription className="text-xs">
                  Configure and run your analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Asset */}
                <div className="space-y-1.5">
                  <Label className="text-xs">Asset</Label>
                  <Select
                    value={settings.assetId}
                    onValueChange={(v) =>
                      setSettings({ ...settings, assetId: v })
                    }
                  >
                    <SelectTrigger className="h-9 bg-background text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover">
                      {assets.map((a) => (
                        <SelectItem key={a.id} value={a.id} className="text-sm">
                          <div className="flex items-center justify-between gap-4">
                            <span>{a.label}</span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {a.name}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedAsset && (
                    <div className="mt-1 flex items-center justify-between rounded-md bg-muted/40 px-2.5 py-1.5 text-xs">
                      <span className="font-mono font-semibold text-foreground">
                        {selectedAsset.priceFormatted ??
                          `$${selectedAsset.currentPrice}`}
                      </span>
                      <span
                        className={cn(
                          "font-medium",
                          (selectedAsset.change24h ?? 0) >= 0
                            ? "text-signal-buy"
                            : "text-signal-sell",
                        )}
                      >
                        {(selectedAsset.change24h ?? 0) >= 0 ? "+" : ""}
                        {selectedAsset.change24h ?? 0}%
                      </span>
                    </div>
                  )}
                </div>

                {/* Timeframe */}
                <div className="space-y-1.5">
                  <Label className="text-xs">Timeframe</Label>
                  <Select
                    value={settings.timeframe}
                    onValueChange={(v) =>
                      setSettings({ ...settings, timeframe: v })
                    }
                  >
                    <SelectTrigger className="h-9 bg-background text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover">
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="hourly">Hourly</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Risk Profile */}
                <div className="space-y-1.5">
                  <Label className="text-xs">Risk Profile</Label>
                  <Select
                    value={settings.riskProfile}
                    onValueChange={(v) =>
                      setSettings({ ...settings, riskProfile: v as RiskLevel })
                    }
                  >
                    <SelectTrigger className="h-9 bg-background text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover">
                      <SelectItem value="Low">Low Risk</SelectItem>
                      <SelectItem value="Medium">Medium Risk</SelectItem>
                      <SelectItem value="High">High Risk</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                {/* Strategy toggles */}
                <div className="space-y-3">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                    Strategy Components
                  </Label>
                  {[
                    {
                      id: "ma",
                      label: "MA Crossover",
                      key: "maEnabled" as const,
                      tooltip:
                        "Moving average crossover signal (20/50 periods)",
                    },
                    {
                      id: "rsi",
                      label: "RSI Filter",
                      key: "rsiEnabled" as const,
                      tooltip: "Filter extreme overbought/oversold conditions",
                    },
                    {
                      id: "stoploss",
                      label: "Stop-Loss",
                      key: "stopLossEnabled" as const,
                      tooltip: "Auto-exit if loss exceeds threshold",
                    },
                  ].map(({ id, label, key, tooltip }) => (
                    <div key={id} className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Label
                          htmlFor={id}
                          className="cursor-pointer text-sm font-normal text-foreground"
                        >
                          {label}
                        </Label>
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="h-3 w-3 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent className="bg-popover max-w-[200px] text-xs">
                            {tooltip}
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <Switch
                        id={id}
                        checked={settings[key]}
                        onCheckedChange={(c) =>
                          setSettings({ ...settings, [key]: c })
                        }
                      />
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Run button */}
                <Button
                  onClick={runAnalysis}
                  disabled={status === "loading"}
                  className="h-10 w-full gap-2 text-sm font-semibold shadow-sm"
                >
                  {status === "loading" ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Analysing…
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4" />
                      Run Analysis
                    </>
                  )}
                </Button>

                {status === "error" && (
                  <p className="text-center text-xs text-signal-sell">
                    Analysis failed. Please try again.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Asset info card */}
            {selectedAsset && (
              <Card className="border-border">
                <CardContent className="p-4">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {selectedAsset.sector}
                  </p>
                  <p className="text-sm font-medium text-foreground">
                    {selectedAsset.label}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {selectedAsset.description}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* ── Main content area ────────────────────────────────────────── */}
          <div className="space-y-6">
            {/* ── Idle state ────────────────────────────────────────────── */}
            {status === "idle" && (
              <Card className="border-dashed border-border bg-muted/20 animate-fade-in">
                <CardContent className="flex flex-col items-center justify-center px-8 py-16 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent">
                    <BarChart2 className="h-8 w-8 text-accent-foreground" />
                  </div>
                  <h2 className="mb-2 text-lg font-semibold text-foreground">
                    Ready to Analyse
                  </h2>
                  <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                    Select an asset, configure your settings, and click{" "}
                    <strong className="text-foreground">Run Analysis</strong> to
                    receive a recommendation with full explanation, risk
                    assessment, and indicator breakdown.
                  </p>
                  <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                    {[
                      { icon: Activity, label: "6 Indicators" },
                      { icon: BookOpen, label: "Full Explanation" },
                      { icon: AlertTriangle, label: "Risk Assessment" },
                    ].map(({ icon: Icon, label }) => (
                      <div
                        key={label}
                        className="rounded-lg border border-border bg-card p-3"
                      >
                        <Icon className="mx-auto mb-1 h-4 w-4 text-muted-foreground" />
                        <p className="text-xs text-muted-foreground">{label}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── Loading state ─────────────────────────────────────────── */}
            {status === "loading" && (
              <div className="space-y-4 animate-fade-in">
                <SkeletonBlock className="h-36 w-full" />
                <div className="grid gap-4 md:grid-cols-2">
                  <SkeletonBlock className="h-48" />
                  <SkeletonBlock className="h-48" />
                </div>
                <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <SkeletonBlock key={i} className="h-24" />
                  ))}
                </div>
                <SkeletonBlock className="h-72 w-full" />
              </div>
            )}

            {/* ── Result state ──────────────────────────────────────────── */}
            {status === "success" && result && (
              <div className="space-y-5 animate-fade-in">
                {/* Recommendation Card */}
                <Card
                  className={cn(
                    "border-2 shadow-sm",
                    getSignalBorderClass(result.signal),
                  )}
                >
                  <CardContent className="p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      {/* Signal circle */}
                      <div
                        className={cn(
                          "flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2",
                          getSignalCircleClass(result.signal),
                        )}
                      >
                        {getSignalIcon(result.signal)}
                      </div>

                      {/* Main info */}
                      <div className="flex-1 space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <span
                            className={cn("text-4xl font-bold tabular-nums", {
                              "text-signal-buy": result.signal === "BUY",
                              "text-signal-sell": result.signal === "SELL",
                              "text-signal-hold": result.signal === "HOLD",
                            })}
                          >
                            {result.signal}
                          </span>
                          <span className="rounded-full bg-card/80 px-3 py-0.5 text-sm font-medium text-foreground border border-border">
                            {result.assetName}
                          </span>
                          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground capitalize">
                            {result.timeframe}
                          </span>
                        </div>

                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {result.summary}
                        </p>

                        {/* Confidence bar */}
                        <div>
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">
                              Confidence Score
                            </span>
                            <span className="font-bold text-foreground">
                              {result.confidence}%
                            </span>
                          </div>
                          <Progress value={result.confidence} className="h-2" />
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex shrink-0 items-center gap-2 sm:flex-col">
                        <Badge
                          variant="outline"
                          className="text-xs text-signal-buy border-signal-buy/30 bg-signal-buy-bg"
                        >
                          Auto-saved
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={runAnalysis}
                          className="gap-1.5 text-xs"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Re-run
                        </Button>
                      </div>
                    </div>

                    {/* Timestamp */}
                    <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      Analysis generated at{" "}
                      {new Date(result.timestamp).toLocaleTimeString(
                        "en-GB",
                      )} ·{" "}
                      {new Date(result.timestamp).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </div>
                  </CardContent>
                </Card>

                {/* Explanation + Risk */}
                <div className="grid gap-5 md:grid-cols-2">
                  <Card className="border-border">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base text-foreground">
                        Explanation
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Why did the system make this recommendation?
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ExplanationPanel reasons={result.reasons} title="" />
                      <Separator className="my-4" />
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                          Plain-language summary
                        </p>
                        <ul className="space-y-1.5">
                          {result.explanation.map((line, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                              {line}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-border">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base text-foreground">
                        Risk Assessment
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Risk level, volatility, and key metrics
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <RiskPanel risk={result.risk} />
                    </CardContent>
                  </Card>
                </div>

                {/* Indicators grid */}
                <Card className="border-border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-foreground">
                      Technical Indicators
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Current values and interpretations for each indicator
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
                      {result.indicators.map((ind) => (
                        <IndicatorCard key={ind.id} indicator={ind} />
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Chart */}
                <Card className="border-border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-foreground">
                      Price Chart
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Price action with Short MA (20) and Long MA (50) overlays
                      · Coloured dots mark BUY / SELL signals
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <PriceChart
                      data={result.chartSeries}
                      signal={result.signal}
                    />
                  </CardContent>
                </Card>
              </div>
            )}

            <Card className="border-border">
              <CardHeader
                className="cursor-pointer select-none pb-3"
                onClick={() => setHistoryOpen((o) => !o)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base text-foreground">
                      Recommendation History
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {history.length} saved analysis records
                    </CardDescription>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    {historyOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </CardHeader>
              {historyOpen && (
                <CardContent className="pt-0">
                  <HistoryTable records={history} />
                  {history.length === 0 && (
                    <p className="mt-3 text-center text-xs text-muted-foreground">
                      No analysis records yet — run an analysis to see it here.
                    </p>
                  )}
                </CardContent>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
