import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  BarChart3,
  Shield,
  TrendingUp,
  ArrowRight,
  AlertTriangle,
  Lightbulb,
  Search,
  Zap,
  FileText,
  CheckCircle,
  History,
  ChevronRight,
  GraduationCap,
  Brain,
} from "lucide-react";

const features = [
  {
    icon: TrendingUp,
    color: "text-signal-buy",
    bg: "bg-signal-buy-bg",
    title: "Explainable Recommendations",
    description:
      "Every BUY, HOLD, or SELL signal comes with 4–5 natural-language reasons, each linked to a specific indicator and value. Nothing is a black box.",
  },
  {
    icon: Shield,
    color: "text-signal-sell",
    bg: "bg-signal-sell-bg",
    title: "Risk Communication",
    description:
      "Understand your exposure with volatility analysis, maximum drawdown estimates, and a plain-language caution note tailored to the signal.",
  },
  {
    icon: BarChart3,
    color: "text-primary",
    bg: "bg-primary/10",
    title: "Walk-Forward Evaluation",
    description:
      "Strategy performance validated with rolling windows to simulate realistic trading conditions — keeping back-testing honest.",
  },
  {
    icon: Lightbulb,
    color: "text-indigo-600",
    bg: "bg-indigo-50",
    title: "Decision Transparency",
    description:
      "The Explainability page shows the full decision trace: from raw price data → indicators → matched rules → final recommendation.",
  },
  {
    icon: History,
    color: "text-signal-hold",
    bg: "bg-signal-hold-bg",
    title: "Recommendation History",
    description:
      "Every analysis is saved so you can review past recommendations, track outcomes, and improve your understanding over time.",
  },
  {
    icon: GraduationCap,
    color: "text-purple-600",
    bg: "bg-purple-50",
    title: "Academic Rigour",
    description:
      "Built as part of a final-year Computer Science project with functional testing, objective mapping, and documented limitations.",
  },
];

const steps = [
  {
    step: "01",
    icon: Search,
    title: "Select an Asset",
    description:
      "Choose from a set of supported assets — including cryptocurrencies, tech stocks, and ETFs.",
  },
  {
    step: "02",
    icon: Zap,
    title: "Run the Analysis",
    description:
      "The system computes MA crossovers, RSI, MACD, and momentum indicators, then matches them to decision rules.",
  },
  {
    step: "03",
    icon: FileText,
    title: "Read the Explanation",
    description:
      "Receive a clear BUY / HOLD / SELL recommendation with reasons, risk level, confidence score, and indicators.",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-20 md:py-32">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/[0.03]" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage:
              "linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div className="container relative mx-auto px-4">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-accent px-4 py-1.5 text-sm font-medium text-accent-foreground animate-fade-in">
              <GraduationCap className="h-4 w-4 text-primary" />
              Final-Year University Project · Computer Science
            </div>
            <h1
              className="mb-6 text-4xl font-bold leading-tight tracking-tight text-foreground md:text-6xl animate-fade-in"
              style={{ animationDelay: "0.1s" }}
            >
              Transparent Financial Decisions,
              <span className="block text-primary">Clearly Explained</span>
            </h1>
            <p
              className="mb-8 text-lg leading-relaxed text-muted-foreground md:text-xl animate-fade-in"
              style={{ animationDelay: "0.2s" }}
            >
              An explainable AI decision-support prototype that provides
              transparent BUY / HOLD / SELL recommendations with full reasoning,
              risk assessment, and confidence scoring — designed for
              novice-to-intermediate investors.
            </p>
            <div
              className="flex flex-col gap-3 sm:flex-row sm:justify-center animate-fade-in"
              style={{ animationDelay: "0.3s" }}
            >
              <Button asChild size="lg" className="gap-2 shadow-md">
                <Link to="/register">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="gap-2">
                <Link to="/login">
                  <Lightbulb className="h-4 w-4" />
                  Sign In
                </Link>
              </Button>
            </div>

            {/* Quick stats */}
            <div
              className="mt-12 grid grid-cols-3 gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm animate-fade-in"
              style={{ animationDelay: "0.4s" }}
            >
              {[
                { value: "3", label: "Signal Types" },
                { value: "6", label: "Indicators" },
                { value: "8", label: "Test Windows" },
              ].map(({ value, label }) => (
                <div key={label} className="text-center">
                  <p className="text-2xl font-bold text-primary">{value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Disclaimer ────────────────────────────────────────────────────── */}
      <section className="border-y border-border bg-signal-hold-bg/60 py-3">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center gap-2 text-sm text-signal-hold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <p className="text-center font-medium">
              Decision-support prototype for educational and research purposes
              only. Not financial advice. Do not use for real trading decisions.
            </p>
          </div>
        </div>
      </section>

      {/* ── How It Works ──────────────────────────────────────────────────── */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="mb-3 text-3xl font-bold text-foreground">
              How It Works
            </h2>
            <p className="text-muted-foreground">
              Three steps from asset selection to an explained recommendation
            </p>
          </div>
          <div className="relative mx-auto grid max-w-4xl gap-6 md:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step.step}
                className="relative flex flex-col items-center text-center animate-fade-in"
                style={{ animationDelay: `${0.1 * index}s` }}
              >
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
                  <step.icon className="h-6 w-6" />
                </div>
                <div className="mb-1 text-3xl font-bold text-primary/20">
                  {step.step}
                </div>
                <h3 className="mb-2 text-lg font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
                {index < steps.length - 1 && (
                  <ChevronRight className="absolute right-0 top-5 hidden h-6 w-6 text-border md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────────────────── */}
      <section className="border-t border-border py-20">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="mb-3 text-3xl font-bold text-foreground">
              Key Features
            </h2>
            <p className="text-muted-foreground">
              Built with transparency, risk awareness, and explainability at its
              core
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <Card
                key={feature.title}
                className="border-border bg-card transition-all hover:shadow-md hover:-translate-y-0.5 animate-fade-in"
                style={{ animationDelay: `${0.08 * index}s` }}
              >
                <CardHeader className="pb-3">
                  <div
                    className={`mb-3 flex h-11 w-11 items-center justify-center rounded-lg ${feature.bg}`}
                  >
                    <feature.icon className={`h-5 w-5 ${feature.color}`} />
                  </div>
                  <CardTitle className="text-base text-foreground">
                    {feature.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── System Preview ────────────────────────────────────────────────── */}
      <section className="bg-muted/30 py-20">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="mb-3 text-3xl font-bold text-foreground">
              What You Will See
            </h2>
            <p className="text-muted-foreground">
              A complete analysis result — recommendation, reasoning, risk, and
              indicators
            </p>
          </div>

          <div className="mx-auto max-w-3xl space-y-4">
            <Card className="border-2 border-signal-buy/40 bg-signal-buy-bg/30 shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-signal-buy-bg border-2 border-signal-buy/30">
                    <TrendingUp className="h-7 w-7 text-signal-buy" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl font-bold text-signal-buy">
                        BUY
                      </span>
                      <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground border border-border">
                        Bitcoin / USD
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Short-term bullish momentum confirmed. Entry conditions
                      are favourable.
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <span>Confidence</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                        <div className="h-full w-[78%] rounded-full bg-signal-buy" />
                      </div>
                      <span className="font-semibold text-signal-buy">78%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border shadow-sm">
              <CardContent className="p-5">
                <div className="mb-3 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold text-foreground">
                    Why this recommendation?
                  </span>
                </div>
                <div className="space-y-2">
                  {[
                    "Short MA (20) crossed above Long MA (50) — bullish crossover confirmed",
                    "RSI at 44.2 — neutral, well below the overbought threshold of 70",
                    "Volume 23% above average — genuine momentum, not a false signal",
                    "Price holding above key support level — reduced downside risk",
                  ].map((reason, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 rounded-md bg-signal-buy-bg/40 px-3 py-2 text-xs text-muted-foreground"
                    >
                      <TrendingUp className="mt-0.5 h-3 w-3 shrink-0 text-signal-buy" />
                      {reason}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="text-center pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                Sign in to run live analysis <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Academic Context ──────────────────────────────────────────────── */}
      <section className="py-20 border-t border-border">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-3xl">
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100">
                <Brain className="h-7 w-7 text-indigo-600" />
              </div>
              <h2 className="mb-3 text-2xl font-bold text-foreground">
                Explainability as a First-Class Feature
              </h2>
              <p className="mb-4 leading-relaxed text-muted-foreground">
                Most financial tools show you an output without showing you why.
                This system is designed around the principle that{" "}
                <strong className="text-foreground">
                  users should always understand the reasoning
                </strong>{" "}
                behind a recommendation before acting on it.
              </p>
              <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
                The Explainability page exposes the complete decision pipeline —
                from raw price data through indicator computation, rule
                matching, confidence scoring, and final natural-language output
                — with no hidden steps.
              </p>
              <Button
                asChild
                variant="outline"
                className="gap-2 border-indigo-300 text-indigo-700 hover:bg-indigo-100"
              >
                <Link to="/explainability">
                  <Lightbulb className="h-4 w-4" />
                  Explore the Explainability Page
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="border-t border-border bg-card py-16">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-3 text-2xl font-bold text-foreground">
              Ready to Explore the Prototype?
            </h2>
            <p className="mb-8 text-muted-foreground">
              Create a free account to run a live analysis, or explore how the
              system was tested and validated on the evaluation page.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button asChild size="lg" className="gap-2">
                <Link to="/register">
                  Create Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/evaluation">View Evaluation Results</Link>
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-medium text-primary hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="border-t border-border bg-background py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary">
                <BarChart3 className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold text-foreground">FinAdvisor</span>
              <span className="text-muted-foreground/60">·</span>
              <span className="text-xs text-muted-foreground">
                Explainable Financial Advisor Bot
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Final-Year University Project · For educational and research
              purposes only · Not financial advice
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
