import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { PageHeader } from "@/components/PageHeader";
import {
  Target,
  Lightbulb,
  AlertTriangle,
  BookOpen,
  GraduationCap,
  Scale,
  Code2,
  CheckCircle2,
  XCircle,
} from "lucide-react";

const objectives = [
  "Develop an explainable trading recommendation system",
  "Implement walk-forward validation methodology",
  "Create intuitive visualizations of trading signals",
  "Provide transparent reasoning for each recommendation",
  "Evaluate performance using industry-standard metrics",
];

const scope = [
  { included: true, item: "Technical analysis indicators (MA, RSI)" },
  { included: true, item: "Historical backtesting on daily data" },
  { included: true, item: "Walk-forward validation framework" },
  { included: true, item: "Explainable recommendation output" },
  { included: false, item: "Real-time trading execution" },
  { included: false, item: "Fundamental analysis" },
  { included: false, item: "Machine learning models" },
  { included: false, item: "High-frequency trading" },
];

const references = [
  {
    id: 1,
    authors: "Murphy, J.J.",
    year: "1999",
    title: "Technical Analysis of the Financial Markets",
    publication: "New York Institute of Finance",
  },
  {
    id: 2,
    authors: "Pardo, R.",
    year: "2008",
    title: "The Evaluation and Optimization of Trading Strategies",
    publication: "Wiley Trading",
  },
  {
    id: 3,
    authors: "Wilder, J.W.",
    year: "1978",
    title: "New Concepts in Technical Trading Systems",
    publication: "Trend Research",
  },
  {
    id: 4,
    authors: "Aronson, D.R.",
    year: "2007",
    title: "Evidence-Based Technical Analysis",
    publication: "Wiley Trading",
  },
  {
    id: 5,
    authors: "Ribeiro, M.T., Singh, S., Guestrin, C.",
    year: "2016",
    title:
      "Why Should I Trust You?: Explaining the Predictions of Any Classifier",
    publication: "KDD '16",
  },
];

const TECH_STACK = [
  { name: "React 18", role: "UI framework", badge: "Frontend" },
  { name: "TypeScript", role: "Type-safe JavaScript", badge: "Language" },
  { name: "Vite", role: "Build tool & dev server", badge: "Tooling" },
  { name: "Tailwind CSS", role: "Utility-first styling", badge: "Styling" },
  { name: "shadcn/ui", role: "Accessible component library", badge: "UI" },
  { name: "Recharts", role: "Data visualisation", badge: "Charts" },
  { name: "React Router v6", role: "Client-side routing", badge: "Routing" },
  { name: "TanStack Query", role: "Server state management", badge: "Data" },
];

export default function About() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-4xl px-4 py-6">
        <PageHeader
          title="About This Project"
          description="Final Year Project — Explainable Financial Advisor Bot. A university prototype exploring transparent, rule-based trading recommendations."
          icon={GraduationCap}
          badge="Academic Project"
        />

        {/* Project Summary */}
        <Card className="mb-6 border-border animate-fade-in">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <GraduationCap className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-foreground">
                  Project Summary
                </CardTitle>
                <CardDescription>
                  Overview of the research project
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <p>
              This project develops a prototype decision-support system for
              financial trading that emphasizes
              <strong className="text-foreground">
                {" "}
                explainability
              </strong> and{" "}
              <strong className="text-foreground">transparency</strong>. Unlike
              black-box machine learning models, this system uses interpretable
              technical analysis rules that provide clear reasoning for each
              recommendation.
            </p>
            <p>
              The prototype implements a walk-forward validation methodology to
              evaluate strategy performance in a more realistic manner than
              traditional backtesting, helping to reduce overfitting and provide
              more reliable performance estimates.
            </p>
            <p>
              This is a{" "}
              <strong className="text-foreground">
                high-fidelity prototype
              </strong>{" "}
              for demonstration purposes only. It uses mock data and is not
              connected to real financial markets.
            </p>
          </CardContent>
        </Card>

        {/* Tech Stack */}
        <Card
          className="mb-6 border-border animate-fade-in"
          style={{ animationDelay: "0.05s" }}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent">
                <Code2 className="h-5 w-5 text-accent-foreground" />
              </div>
              <div>
                <CardTitle className="text-foreground">
                  Technology Stack
                </CardTitle>
                <CardDescription>
                  Libraries and frameworks used in this prototype
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
              {TECH_STACK.map((tech) => (
                <div
                  key={tech.name}
                  className="rounded-lg border border-border bg-muted/20 p-3"
                >
                  <p className="font-semibold text-sm text-foreground">
                    {tech.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{tech.role}</p>
                  <Badge variant="outline" className="mt-2 text-xs">
                    {tech.badge}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Objectives */}
        <Card
          className="mb-6 border-border animate-fade-in"
          style={{ animationDelay: "0.1s" }}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent">
                <Target className="h-5 w-5 text-accent-foreground" />
              </div>
              <CardTitle className="text-foreground">Objectives</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {objectives.map((objective, index) => (
                <li key={index} className="flex items-start gap-2">
                  <Lightbulb className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground">{objective}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Scope */}
        <Card
          className="mb-6 border-border animate-fade-in"
          style={{ animationDelay: "0.2s" }}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent">
                <Scale className="h-5 w-5 text-accent-foreground" />
              </div>
              <CardTitle className="text-foreground">Project Scope</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="mb-3 font-medium text-foreground">Included</h4>
                <ul className="space-y-2">
                  {scope
                    .filter((s) => s.included)
                    .map((item, index) => (
                      <li
                        key={index}
                        className="flex items-center gap-2 text-sm"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-signal-buy" />
                        <span className="text-muted-foreground">
                          {item.item}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-3 font-medium text-foreground">
                  Not Included
                </h4>
                <ul className="space-y-2">
                  {scope
                    .filter((s) => !s.included)
                    .map((item, index) => (
                      <li
                        key={index}
                        className="flex items-center gap-2 text-sm"
                      >
                        <XCircle className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          {item.item}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Disclaimers */}
        <Card
          className="mb-6 border-signal-hold/30 bg-signal-hold-bg animate-fade-in"
          style={{ animationDelay: "0.3s" }}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-signal-hold">
              <AlertTriangle className="h-5 w-5" />
              Important Disclaimers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">Educational Purpose:</strong>{" "}
              This is a university project created for academic demonstration.
              It is not intended for real trading decisions.
            </p>
            <p>
              <strong className="text-foreground">Not Financial Advice:</strong>{" "}
              Nothing in this application constitutes financial, investment, or
              trading advice. Always consult qualified professionals.
            </p>
            <p>
              <strong className="text-foreground">Mock Data:</strong> All data
              shown is simulated for demonstration purposes. Performance metrics
              do not reflect actual trading results.
            </p>
            <p>
              <strong className="text-foreground">Risk Warning:</strong> Trading
              financial instruments involves significant risk of loss. Past
              performance does not guarantee future results.
            </p>
          </CardContent>
        </Card>

        {/* References */}
        <Card
          className="border-border animate-fade-in"
          style={{ animationDelay: "0.4s" }}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent">
                <BookOpen className="h-5 w-5 text-accent-foreground" />
              </div>
              <CardTitle className="text-foreground">References</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {references.map((ref) => (
                <li key={ref.id}>
                  <p className="text-sm text-muted-foreground">
                    <span className="text-foreground">[{ref.id}]</span>{" "}
                    {ref.authors} ({ref.year}). <em>{ref.title}</em>.{" "}
                    {ref.publication}.
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
