import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { Signal } from "@/types";

interface RecommendationBadgeProps {
  signal: Signal;
  size?: "sm" | "md" | "lg" | "xl";
  showIcon?: boolean;
  className?: string;
}

const config = {
  BUY: {
    label: "BUY",
    Icon: TrendingUp,
    classes: "bg-signal-buy-bg text-signal-buy border-signal-buy",
    dot: "bg-signal-buy",
  },
  SELL: {
    label: "SELL",
    Icon: TrendingDown,
    classes: "bg-signal-sell-bg text-signal-sell border-signal-sell",
    dot: "bg-signal-sell",
  },
  HOLD: {
    label: "HOLD",
    Icon: Minus,
    classes: "bg-signal-hold-bg text-signal-hold border-signal-hold",
    dot: "bg-signal-hold",
  },
};

const sizeClasses = {
  sm: { badge: "px-2 py-0.5 text-xs gap-1", icon: "h-3 w-3" },
  md: { badge: "px-3 py-1 text-sm gap-1.5", icon: "h-4 w-4" },
  lg: { badge: "px-4 py-2 text-base gap-2", icon: "h-5 w-5" },
  xl: { badge: "px-6 py-3 text-2xl gap-3 font-bold", icon: "h-7 w-7" },
};

export function RecommendationBadge({
  signal,
  size = "md",
  showIcon = true,
  className,
}: RecommendationBadgeProps) {
  const { label, Icon, classes } = config[signal];
  const { badge, icon } = sizeClasses[size];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-semibold",
        classes,
        badge,
        className,
      )}
    >
      {showIcon && <Icon className={icon} />}
      {label}
    </span>
  );
}
