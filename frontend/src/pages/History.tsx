import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  History as HistoryIcon,
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { Signal, RiskLevel, HistoryRecord } from "@/types";
import { historyService } from "@/services/historyService";

function SignalBadge({ signal }: { signal: Signal }) {
  const styles: Record<Signal, string> = {
    BUY: "bg-signal-buy-bg text-signal-buy border-signal-buy/30",
    SELL: "bg-signal-sell-bg text-signal-sell border-signal-sell/30",
    HOLD: "bg-signal-hold-bg text-signal-hold border-signal-hold/30",
  };
  return (
    <Badge variant="outline" className={cn("font-semibold", styles[signal])}>
      {signal}
    </Badge>
  );
}

function RiskBadge({ level }: { level: RiskLevel }) {
  const styles: Record<RiskLevel, string> = {
    Low: "bg-signal-buy-bg text-signal-buy border-signal-buy/30",
    Medium: "bg-signal-hold-bg text-signal-hold border-signal-hold/30",
    High: "bg-signal-sell-bg text-signal-sell border-signal-sell/30",
  };
  return (
    <Badge variant="outline" className={cn("text-xs", styles[level])}>
      {level}
    </Badge>
  );
}

function OutcomeIcon({ outcome }: { outcome?: string }) {
  if (outcome === "profit")
    return <TrendingUp className="h-4 w-4 text-signal-buy" />;
  if (outcome === "loss")
    return <TrendingDown className="h-4 w-4 text-signal-sell" />;
  return <Minus className="h-4 w-4 text-muted-foreground" />;
}

export default function HistoryPage() {
  const [historyData, setHistoryData] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [signalFilter, setSignalFilter] = useState<"ALL" | Signal>("ALL");
  const [riskFilter, setRiskFilter] = useState<"ALL" | RiskLevel>("ALL");

  useEffect(() => {
    historyService
      .getAll()
      .then(setHistoryData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return historyData.filter((r) => {
      const matchSearch =
        !search || r.assetName.toLowerCase().includes(search.toLowerCase());
      const matchSignal = signalFilter === "ALL" || r.signal === signalFilter;
      const matchRisk = riskFilter === "ALL" || r.riskLevel === riskFilter;
      return matchSearch && matchSignal && matchRisk;
    });
  }, [historyData, search, signalFilter, riskFilter]);

  const clearFilters = () => {
    setSearch("");
    setSignalFilter("ALL");
    setRiskFilter("ALL");
  };

  const hasFilters = search || signalFilter !== "ALL" || riskFilter !== "ALL";

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <HistoryIcon className="h-5 w-5 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            Analysis History
          </h1>
        </div>
        <p className="text-sm text-muted-foreground ml-12">
          All AI-generated recommendations saved to your account.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span className="ml-3 text-sm text-muted-foreground">
            Loading history…
          </span>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["BUY", "HOLD", "SELL"] as Signal[]).map((sig) => {
              const count = historyData.filter((r) => r.signal === sig).length;
              const colors: Record<Signal, string> = {
                BUY: "text-signal-buy",
                HOLD: "text-signal-hold",
                SELL: "text-signal-sell",
              };
              return (
                <Card key={sig} className="border-border">
                  <CardHeader className="pb-1 pt-3 px-4">
                    <CardTitle className="text-xs text-muted-foreground font-normal">
                      {sig} signals
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-3">
                    <p className={cn("text-2xl font-bold", colors[sig])}>
                      {count}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
            <Card className="border-border">
              <CardHeader className="pb-1 pt-3 px-4">
                <CardTitle className="text-xs text-muted-foreground font-normal">
                  Total records
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3">
                <p className="text-2xl font-bold text-foreground">
                  {historyData.length}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="border-border">
            <CardContent className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by asset name…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
                  <Select
                    value={signalFilter}
                    onValueChange={(v) =>
                      setSignalFilter(v as typeof signalFilter)
                    }
                  >
                    <SelectTrigger className="w-[120px]">
                      <SelectValue placeholder="Signal" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All signals</SelectItem>
                      <SelectItem value="BUY">BUY</SelectItem>
                      <SelectItem value="HOLD">HOLD</SelectItem>
                      <SelectItem value="SELL">SELL</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={riskFilter}
                    onValueChange={(v) => setRiskFilter(v as typeof riskFilter)}
                  >
                    <SelectTrigger className="w-[110px]">
                      <SelectValue placeholder="Risk" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All risk</SelectItem>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                    </SelectContent>
                  </Select>
                  {hasFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Table */}
          <Card className="border-border">
            <CardContent className="p-0">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <HistoryIcon className="h-10 w-10 text-muted-foreground/40 mb-3" />
                  <p className="font-medium text-foreground">
                    No records match your filters
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Try adjusting your search or clearing filters
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Asset</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Signal</TableHead>
                        <TableHead>Confidence</TableHead>
                        <TableHead>Risk</TableHead>
                        <TableHead>Entry</TableHead>
                        <TableHead>Current</TableHead>
                        <TableHead>Outcome</TableHead>
                        <TableHead className="pr-4">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((record) => (
                        <TableRow key={record.id} className="hover:bg-muted/30">
                          <TableCell className="pl-4 font-medium text-foreground">
                            {record.assetName}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                            {new Date(record.date).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </TableCell>
                          <TableCell>
                            <SignalBadge signal={record.signal} />
                          </TableCell>
                          <TableCell>
                            <span className="text-sm font-medium text-foreground">
                              {record.confidence}%
                            </span>
                          </TableCell>
                          <TableCell>
                            <RiskBadge level={record.riskLevel} />
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {record.entryPrice}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {record.currentPrice ?? "—"}
                          </TableCell>
                          <TableCell>
                            {record.outcome ? (
                              <div className="flex items-center gap-1.5">
                                <OutcomeIcon outcome={record.outcome} />
                                <span
                                  className={cn(
                                    "text-xs font-semibold capitalize",
                                    record.outcome === "profit"
                                      ? "text-signal-buy"
                                      : record.outcome === "loss"
                                        ? "text-signal-sell"
                                        : "text-muted-foreground",
                                  )}
                                >
                                  {record.outcome}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs italic text-muted-foreground">
                                {record.status === "active"
                                  ? "Pending (5d)"
                                  : "—"}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="pr-4">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs capitalize",
                                record.status === "active"
                                  ? "border-primary/30 text-primary bg-primary/10"
                                  : "border-muted text-muted-foreground",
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
              )}
            </CardContent>
          </Card>

          {/* Footer hint */}
          <p className="text-center text-xs text-muted-foreground">
            Showing {filtered.length} of {historyData.length} records ·{" "}
            <Link to="/dashboard" className="text-primary hover:underline">
              Run a new analysis
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
