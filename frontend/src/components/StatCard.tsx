import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  variant?: "default" | "positive" | "negative" | "neutral";
  note?: string;
  className?: string;
}

const variantClasses = {
  default: { icon: "bg-primary/10 text-primary", value: "text-foreground" },
  positive: {
    icon: "bg-signal-buy-bg text-signal-buy",
    value: "text-signal-buy",
  },
  negative: {
    icon: "bg-signal-sell-bg text-signal-sell",
    value: "text-signal-sell",
  },
  neutral: {
    icon: "bg-signal-hold-bg text-signal-hold",
    value: "text-signal-hold",
  },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  variant = "default",
  note,
  className,
}: StatCardProps) {
  const { icon: iconClass, value: valueClass } = variantClasses[variant];

  return (
    <Card className={cn("border-border", className)}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {Icon && (
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                iconClass,
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm text-muted-foreground">{label}</p>
            <p className={cn("mt-0.5 text-xl font-bold", valueClass)}>
              {value}
            </p>
            {note && (
              <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
