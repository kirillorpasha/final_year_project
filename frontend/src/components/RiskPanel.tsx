import { cn } from "@/lib/utils";
import { AlertTriangle, Shield, TrendingUp } from "lucide-react";
import type { RiskData } from "@/types";

interface RiskPanelProps {
  risk: RiskData;
  className?: string;
}

const riskConfig = {
  Low: {
    color: "text-signal-buy",
    bg: "bg-signal-buy-bg",
    border: "border-signal-buy/30",
    Icon: Shield,
    description: "Risk is within a manageable range.",
  },
  Medium: {
    color: "text-signal-hold",
    bg: "bg-signal-hold-bg",
    border: "border-signal-hold/30",
    Icon: TrendingUp,
    description: "Moderate risk. Monitor position closely.",
  },
  High: {
    color: "text-signal-sell",
    bg: "bg-signal-sell-bg",
    border: "border-signal-sell/30",
    Icon: AlertTriangle,
    description: "Elevated risk. Consider reducing position size.",
  },
};

export function RiskPanel({ risk, className }: RiskPanelProps) {
  const { color, bg, border, Icon, description } = riskConfig[risk.level];

  return (
    <div className={cn("space-y-4", className)}>
      {/* Risk level badge */}
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg border p-3",
          bg,
          border,
        )}
      >
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            bg,
          )}
        >
          <Icon className={cn("h-5 w-5", color)} />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Risk Level</p>
          <p className={cn("text-lg font-bold", color)}>{risk.level}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>

      {/* Metrics */}
      <div className="space-y-2">
        {[
          {
            label: "Volatility (30d)",
            value: risk.volatility,
            tooltip: "Annualised standard deviation of returns",
          },
          {
            label: "Max Drawdown",
            value: risk.maxDrawdown,
            valueClass: "text-signal-sell",
            tooltip: "Largest peak-to-trough decline in the test period",
          },
          {
            label: "Sharpe Ratio",
            value: String(risk.sharpe),
            tooltip:
              "Risk-adjusted return measure — higher is better (>1 is good)",
          },
        ].map(({ label, value, valueClass, tooltip }) => (
          <div
            key={label}
            className="flex items-center justify-between gap-2 rounded border border-border bg-card px-3 py-2"
          >
            <span className="text-xs text-muted-foreground" title={tooltip}>
              {label}
            </span>
            <span
              className={cn(
                "text-sm font-semibold tabular-nums text-foreground",
                valueClass,
              )}
            >
              {value}
            </span>
          </div>
        ))}
      </div>

      {/* Caution note */}
      <div className="flex items-start gap-2 rounded-lg border border-signal-hold/20 bg-signal-hold-bg/40 p-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-signal-hold" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          {risk.caution}
        </p>
      </div>
    </div>
  );
}
