import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus, CheckCircle } from "lucide-react";
import type { ExplanationReason } from "@/types";

interface ExplanationPanelProps {
  reasons: ExplanationReason[];
  title?: string;
  className?: string;
}

const contributionConfig = {
  positive: {
    Icon: TrendingUp,
    iconClass: "text-signal-buy",
    bgClass: "bg-signal-buy-bg/50",
    borderClass: "border-signal-buy/20",
  },
  negative: {
    Icon: TrendingDown,
    iconClass: "text-signal-sell",
    bgClass: "bg-signal-sell-bg/50",
    borderClass: "border-signal-sell/20",
  },
  neutral: {
    Icon: Minus,
    iconClass: "text-signal-hold",
    bgClass: "bg-signal-hold-bg/50",
    borderClass: "border-signal-hold/20",
  },
};

export function ExplanationPanel({
  reasons,
  title = "Why this recommendation?",
  className,
}: ExplanationPanelProps) {
  return (
    <div className={cn("space-y-3", className)}>
      {title && (
        <div className="flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        </div>
      )}
      <div className="space-y-2">
        {reasons.map((reason, index) => {
          const { Icon, iconClass, bgClass, borderClass } =
            contributionConfig[reason.contribution];
          return (
            <div
              key={index}
              className={cn("rounded-lg border p-3", bgClass, borderClass)}
            >
              <div className="mb-1 flex items-center gap-2">
                <Icon className={cn("h-3.5 w-3.5 shrink-0", iconClass)} />
                <span className="text-xs font-semibold text-foreground">
                  {reason.indicator}
                </span>
                <span className="ml-auto rounded bg-card px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                  {reason.value}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {reason.interpretation}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
