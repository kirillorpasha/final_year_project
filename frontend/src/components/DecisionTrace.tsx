import { cn } from "@/lib/utils";
import {
  Database,
  Activity,
  GitBranch,
  BarChart2,
  MessageSquare,
  CheckCircle2,
} from "lucide-react";
import type { DecisionTraceStep, TracePhase } from "@/types";

interface DecisionTraceProps {
  steps: DecisionTraceStep[];
  className?: string;
}

const phaseConfig: Record<
  TracePhase,
  { Icon: React.ElementType; color: string; bg: string }
> = {
  data: {
    Icon: Database,
    color: "text-blue-600",
    bg: "bg-blue-50 border-blue-200",
  },
  signal: {
    Icon: Activity,
    color: "text-purple-600",
    bg: "bg-purple-50 border-purple-200",
  },
  rule: {
    Icon: GitBranch,
    color: "text-amber-600",
    bg: "bg-amber-50 border-amber-200",
  },
  aggregate: {
    Icon: BarChart2,
    color: "text-primary",
    bg: "bg-accent border-accent-foreground/20",
  },
  explain: {
    Icon: MessageSquare,
    color: "text-indigo-600",
    bg: "bg-indigo-50 border-indigo-200",
  },
};

export function DecisionTrace({ steps, className }: DecisionTraceProps) {
  return (
    <div className={cn("space-y-1", className)}>
      {steps.map((step, idx) => {
        const { Icon, color, bg } = phaseConfig[step.phase];
        const isLast = idx === steps.length - 1;

        return (
          <div key={step.step} className="flex gap-4">
            {/* Connector column */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                  step.triggered ? bg : "bg-muted border-border",
                )}
              >
                {step.triggered ? (
                  <Icon className={cn("h-4 w-4", color)} />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
                )}
              </div>
              {!isLast && (
                <div
                  className={cn(
                    "mt-1 w-0.5 flex-1 rounded-full",
                    step.triggered ? "bg-primary/30" : "bg-border",
                  )}
                  style={{ minHeight: "20px" }}
                />
              )}
            </div>

            {/* Content */}
            <div
              className={cn(
                "mb-4 flex-1 rounded-lg border p-3",
                step.triggered ? bg : "bg-muted/30 border-border",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Step {step.step}
                    </span>
                    {step.triggered ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs text-muted-foreground/60">
                        skipped
                      </span>
                    )}
                  </div>
                  <p
                    className={cn(
                      "mt-0.5 font-semibold",
                      step.triggered
                        ? "text-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {step.description}
                  </p>
                </div>
                {step.value && (
                  <span className="shrink-0 rounded-md bg-card px-2 py-1 font-mono text-xs font-medium text-foreground shadow-sm">
                    {step.value}
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground/80 italic">
                {step.detail}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
