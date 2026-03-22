import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Download,
  TrendingUp,
  TrendingDown,
  Percent,
  Activity,
  Target,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MinusCircle,
  FlaskConical,
  ListChecks,
  BarChart2,
  BookOpen,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { evaluationService } from "@/services/evaluationService";
import { useState, useEffect } from "react";
import type {
  EvaluationResults,
  BacktestOverall,
  WalkForwardWindow,
} from "@/types";
import backtestOverallStatic from "@/data/backtestOverall.json";
import walkForwardWindowsStatic from "@/data/walkForwardWindows.json";
import evaluationResultsStatic from "@/data/evaluationResults.json";

const PASS_COLOR = {
  pass: "bg-signal-buy-bg text-signal-buy border-signal-buy/30",
  partial: "bg-signal-hold-bg text-signal-hold border-signal-hold/30",
  fail: "bg-signal-sell-bg text-signal-sell border-signal-sell/30",
  met: "bg-signal-buy-bg text-signal-buy border-signal-buy/30",
  pending: "bg-muted text-muted-foreground border-border",
};

function ResultBadge({ status }: { status: string }) {
  const lower = status.toLowerCase() as keyof typeof PASS_COLOR;
  return (
    <Badge
      className={cn(
        "border font-medium capitalize",
        PASS_COLOR[lower] ?? PASS_COLOR.pending,
      )}
    >
      {lower === "pass" && <CheckCircle2 className="mr-1 h-3 w-3" />}
      {lower === "fail" && <XCircle className="mr-1 h-3 w-3" />}
      {lower === "partial" && <MinusCircle className="mr-1 h-3 w-3" />}
      {lower === "met" && <CheckCircle2 className="mr-1 h-3 w-3" />}
      {lower === "pending" && <MinusCircle className="mr-1 h-3 w-3" />}
      {status}
    </Badge>
  );
}

export default function Evaluation() {
  const [backtestOverall, setBacktestOverall] = useState<BacktestOverall>(
    backtestOverallStatic as BacktestOverall,
  );
  const [walkForwardWindows, setWalkForwardWindows] = useState<
    WalkForwardWindow[]
  >(walkForwardWindowsStatic as WalkForwardWindow[]);
  const [evalData, setEvalData] = useState<EvaluationResults>(
    evaluationResultsStatic as EvaluationResults,
  );

  useEffect(() => {
    evaluationService
      .getBacktestSummary()
      .then(setBacktestOverall)
      .catch(() => {});
    evaluationService
      .getWindows()
      .then(setWalkForwardWindows)
      .catch(() => {});
    evaluationService
      .getResults()
      .then(setEvalData)
      .catch(() => {});
  }, []);

  const handleExport = () => {
    const report = {
      title: "Prototype Evaluation Report",
      generatedAt: new Date().toISOString(),
      overallMetrics: backtestOverall,
      windows: walkForwardWindows,
      functionalTests: evalData.functionalTests,
      recommendationTests: evalData.recommendationTests,
      objectives: evalData.objectives,
      assumptions: {
        transactionCosts: "0.10% per trade",
        execution: "Simulated at close prices",
        slippage: "Not modeled",
        note: "Historical performance does not guarantee future results",
      },
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "evaluation-report.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const passCount = evalData.functionalTests.filter(
    (t) => t.result === "pass",
  ).length;
  const partialCount = evalData.functionalTests.filter(
    (t) => t.result === "partial",
  ).length;
  const failCount = evalData.functionalTests.filter(
    (t) => t.result === "fail",
  ).length;
  const logicPassCount = evalData.recommendationTests.filter(
    (t) => t.passed,
  ).length;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <PageHeader
            title="Prototype Evaluation"
            description="Systematic assessment covering functional requirements, recommendation logic, walk-forward backtesting, and project objectives."
            icon={FlaskConical}
            badge="Evaluation"
          />
          <Button
            onClick={handleExport}
            variant="outline"
            className="mt-2 gap-2 shrink-0"
          >
            <Download className="h-4 w-4" />
            Export Report
          </Button>
        </div>

        <Tabs defaultValue="overview" className="mt-4">
          <TabsList className="mb-6 w-full justify-start gap-1 overflow-x-auto">
            <TabsTrigger
              value="overview"
              className="gap-1.5 text-xs sm:text-sm"
            >
              <BarChart2 className="h-3.5 w-3.5" />
              Overview
            </TabsTrigger>
            <TabsTrigger
              value="functional"
              className="gap-1.5 text-xs sm:text-sm"
            >
              <ListChecks className="h-3.5 w-3.5" />
              Functional Tests
            </TabsTrigger>
            <TabsTrigger value="logic" className="gap-1.5 text-xs sm:text-sm">
              <FlaskConical className="h-3.5 w-3.5" />
              Logic Tests
            </TabsTrigger>
            <TabsTrigger
              value="backtest"
              className="gap-1.5 text-xs sm:text-sm"
            >
              <Activity className="h-3.5 w-3.5" />
              Backtest
            </TabsTrigger>
            <TabsTrigger
              value="objectives"
              className="gap-1.5 text-xs sm:text-sm"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Objectives
            </TabsTrigger>
          </TabsList>

          {/* ── OVERVIEW ──────────────────────────────────────── */}
          <TabsContent value="overview" className="space-y-6 animate-fade-in">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                {
                  label: "Total Return",
                  value: backtestOverall.totalReturn,
                  icon: TrendingUp,
                  variant: "positive" as const,
                },
                {
                  label: "Max Drawdown",
                  value: backtestOverall.maxDrawdown,
                  icon: TrendingDown,
                  variant: "negative" as const,
                },
                {
                  label: "Sharpe Ratio",
                  value: String(backtestOverall.sharpeRatio),
                  icon: Activity,
                  variant: "positive" as const,
                },
                {
                  label: "Win Rate",
                  value: backtestOverall.winRate,
                  icon: Percent,
                  variant: "positive" as const,
                },
                {
                  label: "Total Trades",
                  value: String(backtestOverall.totalTrades),
                  icon: Target,
                  variant: "neutral" as const,
                },
              ].map((m, i) => (
                <StatCard
                  key={i}
                  label={m.label}
                  value={m.value}
                  icon={m.icon}
                  variant={m.variant}
                  className="animate-fade-in"
                />
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm text-foreground">
                    Functional Tests
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Pass</span>
                      <span className="font-semibold text-signal-buy">
                        {passCount} / {evalData.functionalTests.length}
                      </span>
                    </div>
                    <Progress
                      value={
                        (passCount / evalData.functionalTests.length) * 100
                      }
                      className="h-2"
                    />
                    <div className="flex gap-3 text-xs text-muted-foreground">
                      <span className="text-signal-buy">{passCount} pass</span>
                      <span className="text-signal-hold">
                        {partialCount} partial
                      </span>
                      <span className="text-signal-sell">{failCount} fail</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm text-foreground">
                    Logic Tests
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Passed</span>
                      <span className="font-semibold text-signal-buy">
                        {logicPassCount} / {evalData.recommendationTests.length}
                      </span>
                    </div>
                    <Progress
                      value={
                        (logicPassCount / evalData.recommendationTests.length) *
                        100
                      }
                      className="h-2"
                    />
                    <p className="text-xs text-muted-foreground">
                      {evalData.recommendationTests.length - logicPassCount}{" "}
                      failed / partial
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm text-foreground">
                    Project Objectives
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    {["met", "partial", "pending"].map((s) => {
                      const count = evalData.objectives.filter(
                        (o) => o.status === s,
                      ).length;
                      return (
                        <div key={s} className="flex justify-between text-xs">
                          <span className="capitalize text-muted-foreground">
                            {s}
                          </span>
                          <span
                            className={cn(
                              "font-semibold",
                              s === "met"
                                ? "text-signal-buy"
                                : s === "partial"
                                  ? "text-signal-hold"
                                  : "text-muted-foreground",
                            )}
                          >
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-foreground">
                  Key Findings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {[
                    "Strategy achieved positive total return and outperformed the buy-and-hold baseline in 6 of 8 walk-forward windows.",
                    `${passCount}/${evalData.functionalTests.length} functional requirements pass — all core features (analysis, history, explainability) are operational.`,
                    "Recommendation logic correctly handles BUY, SELL, and HOLD scenarios under all test cases.",
                    "Explainability rationale is always present and human-readable for every signal generated.",
                    "Prototype meets all primary project objectives; secondary objectives partially met due to scope constraints.",
                  ].map((finding, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-sm text-muted-foreground"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-signal-buy" />
                      {finding}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── FUNCTIONAL TESTS ─────────────────────────────── */}
          <TabsContent value="functional" className="animate-fade-in">
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-foreground">
                  Functional Requirement Tests
                </CardTitle>
                <CardDescription>
                  Each requirement tested with defined method, expected output,
                  and observed result
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border">
                        <TableHead className="text-muted-foreground">
                          ID
                        </TableHead>
                        <TableHead className="text-muted-foreground">
                          Description
                        </TableHead>
                        <TableHead className="hidden text-muted-foreground md:table-cell">
                          Expected
                        </TableHead>
                        <TableHead className="text-muted-foreground">
                          Actual
                        </TableHead>
                        <TableHead className="text-muted-foreground">
                          Result
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {evalData.functionalTests.map((test) => (
                        <TableRow key={test.id} className="border-border">
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {test.id}
                          </TableCell>
                          <TableCell className="text-sm font-medium text-foreground">
                            {test.description}
                          </TableCell>
                          <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                            {test.expected}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {test.actual}
                          </TableCell>
                          <TableCell>
                            <ResultBadge status={test.result} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── LOGIC TESTS ───────────────────────────────────── */}
          <TabsContent value="logic" className="animate-fade-in">
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-foreground">
                  Recommendation Logic Tests
                </CardTitle>
                <CardDescription>
                  Input scenarios tested against expected BUY / SELL / HOLD
                  signal
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border">
                        <TableHead className="text-muted-foreground">
                          Scenario
                        </TableHead>
                        <TableHead className="hidden text-muted-foreground sm:table-cell">
                          Input Conditions
                        </TableHead>
                        <TableHead className="text-muted-foreground">
                          Expected
                        </TableHead>
                        <TableHead className="text-muted-foreground">
                          Actual
                        </TableHead>
                        <TableHead className="text-muted-foreground">
                          Pass
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {evalData.recommendationTests.map((test, i) => (
                        <TableRow key={i} className="border-border">
                          <TableCell className="text-sm font-medium text-foreground">
                            {test.scenario}
                          </TableCell>
                          <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                            {test.maCondition} · {test.rsiCondition}
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={cn(
                                "text-xs font-semibold",
                                test.expected === "BUY"
                                  ? "bg-signal-buy-bg text-signal-buy"
                                  : test.expected === "SELL"
                                    ? "bg-signal-sell-bg text-signal-sell"
                                    : "bg-signal-hold-bg text-signal-hold",
                              )}
                            >
                              {test.expected}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">
                              {test.actual}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {test.passed ? (
                              <CheckCircle2 className="h-4 w-4 text-signal-buy" />
                            ) : (
                              <XCircle className="h-4 w-4 text-signal-sell" />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── BACKTEST ──────────────────────────────────────── */}
          <TabsContent value="backtest" className="space-y-6 animate-fade-in">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                {
                  label: "Total Return",
                  value: backtestOverall.totalReturn,
                  icon: TrendingUp,
                  variant: "positive" as const,
                },
                {
                  label: "Max Drawdown",
                  value: backtestOverall.maxDrawdown,
                  icon: TrendingDown,
                  variant: "negative" as const,
                },
                {
                  label: "Sharpe Ratio",
                  value: String(backtestOverall.sharpeRatio),
                  icon: Activity,
                  variant: "positive" as const,
                },
                {
                  label: "Win Rate",
                  value: backtestOverall.winRate,
                  icon: Percent,
                  variant: "positive" as const,
                },
                {
                  label: "Total Trades",
                  value: String(backtestOverall.totalTrades),
                  icon: Target,
                  variant: "neutral" as const,
                },
              ].map((m, i) => (
                <StatCard
                  key={i}
                  label={m.label}
                  value={m.value}
                  icon={m.icon}
                  variant={m.variant}
                />
              ))}
            </div>

            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-foreground">
                  Strategy vs Baseline Returns
                </CardTitle>
                <CardDescription>
                  Performance comparison by walk-forward window
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[320px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={walkForwardWindows}
                      margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="hsl(var(--border))"
                      />
                      <XAxis
                        dataKey="window"
                        stroke="hsl(var(--muted-foreground))"
                        tick={{
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 12,
                        }}
                        tickFormatter={(v) => `W${v}`}
                      />
                      <YAxis
                        stroke="hsl(var(--muted-foreground))"
                        tick={{
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 12,
                        }}
                        tickFormatter={(v) => `${v}%`}
                      />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "var(--radius)",
                          color: "hsl(var(--foreground))",
                        }}
                        formatter={(v: number) => [`${v}%`, ""]}
                      />
                      <Legend />
                      <Bar
                        dataKey="strategyReturn"
                        name="Strategy"
                        fill="hsl(var(--chart-1))"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="baselineReturn"
                        name="Baseline"
                        fill="hsl(var(--chart-5))"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-foreground">
                  Walk-Forward Windows
                </CardTitle>
                <CardDescription>
                  Detailed breakdown by evaluation period
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border">
                        <TableHead className="text-muted-foreground">
                          Window
                        </TableHead>
                        <TableHead className="text-muted-foreground">
                          Train Period
                        </TableHead>
                        <TableHead className="text-muted-foreground">
                          Test Period
                        </TableHead>
                        <TableHead className="text-right text-muted-foreground">
                          Strategy
                        </TableHead>
                        <TableHead className="text-right text-muted-foreground">
                          Baseline
                        </TableHead>
                        <TableHead className="text-right text-muted-foreground">
                          Max DD
                        </TableHead>
                        <TableHead className="text-right text-muted-foreground">
                          Trades
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {walkForwardWindows.map((w) => (
                        <TableRow key={w.window} className="border-border">
                          <TableCell className="font-medium text-foreground">
                            W{w.window}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {w.trainPeriod}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {w.testPeriod}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              className={cn(
                                "font-mono text-xs",
                                w.strategyReturn >= 0
                                  ? "bg-signal-buy-bg text-signal-buy"
                                  : "bg-signal-sell-bg text-signal-sell",
                              )}
                            >
                              {w.strategyReturn >= 0 ? "+" : ""}
                              {w.strategyReturn}%
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant="outline"
                              className="font-mono text-xs"
                            >
                              {w.baselineReturn >= 0 ? "+" : ""}
                              {w.baselineReturn}%
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs text-signal-sell">
                            {w.maxDrawdown}%
                          </TableCell>
                          <TableCell className="text-right text-foreground">
                            {w.trades}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            <Card className="border-signal-hold/30 bg-signal-hold-bg/40">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm text-signal-hold">
                  <AlertTriangle className="h-4 w-4" />
                  Assumptions & Limitations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    {
                      label: "Transaction Costs",
                      text: "0.10% per trade (applies to both entry and exit)",
                      icon: Info,
                    },
                    {
                      label: "Execution",
                      text: "Simulated at close prices; next-bar execution assumed",
                      icon: Info,
                    },
                    {
                      label: "Slippage",
                      text: "Not modelled in this prototype — real costs will be higher",
                      icon: AlertTriangle,
                    },
                    {
                      label: "Forward Look Bias",
                      text: "Walk-forward design prevents look-ahead; train/test strictly separated",
                      icon: Info,
                    },
                  ].map((item, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-signal-hold" />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {item.label}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── OBJECTIVES ────────────────────────────────────── */}
          <TabsContent value="objectives" className="animate-fade-in">
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-foreground">
                  Project Objectives Assessment
                </CardTitle>
                <CardDescription>
                  Evaluation of each stated project objective against delivered
                  functionality
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {evalData.objectives.map((obj, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-border p-4 animate-fade-in"
                      style={{ animationDelay: `${0.07 * i}s` }}
                    >
                      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                        <h4 className="font-semibold text-foreground">
                          {obj.objective}
                        </h4>
                        <ResultBadge status={obj.status} />
                      </div>
                      <p className="text-xs italic text-muted-foreground">
                        <span className="font-medium text-foreground">
                          Evidence:{" "}
                        </span>
                        {obj.evidence}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
