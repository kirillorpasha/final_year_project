import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { IndicatorData } from "@/types";

interface IndicatorCardProps {
  indicator: IndicatorData;
  className?: string;
}

const statusConfig = {
  bullish: {
    icon: TrendingUp,
    badge: "bg-signal-buy-bg text-signal-buy border-signal-buy/30",
    label: "Bullish",
  },
  bearish: {
    icon: TrendingDown,
    badge: "bg-signal-sell-bg text-signal-sell border-signal-sell/30",
    label: "Bearish",
  },
  neutral: {
    icon: Minus,
    badge: "bg-signal-hold-bg text-signal-hold border-signal-hold/30",
    label: "Neutral",
  },
};

export function IndicatorCard({ indicator, className }: IndicatorCardProps) {
  const { icon: Icon, badge, label } = statusConfig[indicator.status];

  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-sm",
        className,
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {indicator.shortName}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
            badge,
          )}
        >
          <Icon className="h-3 w-3" />
          {label}
        </span>
      </div>
      <p className="text-lg font-bold text-foreground">{indicator.value}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {indicator.interpretation}
      </p>
    </div>
  );
}
