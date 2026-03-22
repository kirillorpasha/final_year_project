import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { HistoryRecord } from "@/types";

interface HistoryTableProps {
  records: HistoryRecord[];
  className?: string;
}

const signalColors = {
  BUY: "bg-signal-buy-bg text-signal-buy border-signal-buy/30",
  SELL: "bg-signal-sell-bg text-signal-sell border-signal-sell/30",
  HOLD: "bg-signal-hold-bg text-signal-hold border-signal-hold/30",
};

const outcomeColors = {
  profit: "text-signal-buy",
  loss: "text-signal-sell",
  neutral: "text-signal-hold",
};

const statusColors = {
  active: "bg-blue-50 text-blue-600 border-blue-200",
  closed: "bg-muted text-muted-foreground border-border",
  expired: "bg-signal-hold-bg text-signal-hold border-signal-hold/30",
};

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function HistoryTable({ records, className }: HistoryTableProps) {
  if (records.length === 0) {
    return (
      <div
        className={cn(
          "rounded-lg border border-dashed border-border p-8 text-center",
          className,
        )}
      >
        <p className="text-sm text-muted-foreground">
          No history records to display.
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-border",
        className,
      )}
    >
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="text-xs">Date</TableHead>
            <TableHead className="text-xs">Asset</TableHead>
            <TableHead className="text-xs">Signal</TableHead>
            <TableHead className="text-xs text-right">Confidence</TableHead>
            <TableHead className="text-xs">Risk</TableHead>
            <TableHead className="text-xs">Entry</TableHead>
            <TableHead className="text-xs">Outcome</TableHead>
            <TableHead className="text-xs">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => (
            <TableRow key={record.id} className="group hover:bg-muted/30">
              <TableCell className="py-2 text-xs text-muted-foreground whitespace-nowrap">
                {formatDate(record.date)}
              </TableCell>
              <TableCell className="py-2">
                <span className="text-xs font-semibold text-foreground">
                  {record.assetName}
                </span>
              </TableCell>
              <TableCell className="py-2">
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs font-semibold",
                    signalColors[record.signal],
                  )}
                >
                  {record.signal}
                </Badge>
              </TableCell>
              <TableCell className="py-2 text-right">
                <div className="flex flex-col items-end gap-0.5">
                  <span className="font-mono text-xs font-medium text-foreground">
                    {record.confidence}%
                  </span>
                  <span
                    className={cn("text-[10px] font-medium", {
                      "text-signal-buy": record.confidence >= 50,
                      "text-amber-500":
                        record.confidence >= 38 && record.confidence < 50,
                      "text-muted-foreground": record.confidence < 38,
                    })}
                  >
                    {record.confidence >= 50
                      ? "High"
                      : record.confidence >= 38
                        ? "Moderate"
                        : "Low"}
                  </span>
                </div>
              </TableCell>
              <TableCell className="py-2 text-xs text-muted-foreground">
                {record.riskLevel}
              </TableCell>
              <TableCell className="py-2 font-mono text-xs text-foreground">
                {record.entryPrice}
              </TableCell>
              <TableCell className="py-2">
                {record.outcome ? (
                  <span
                    className={cn(
                      "text-xs font-semibold capitalize",
                      outcomeColors[record.outcome],
                    )}
                  >
                    {record.outcome}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground italic">
                    {record.status === "active" ? "Pending (5d)" : "–"}
                  </span>
                )}
              </TableCell>
              <TableCell className="py-2">
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs capitalize",
                    statusColors[record.status],
                  )}
                >
                  {record.status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
