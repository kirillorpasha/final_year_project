import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceDot,
  Legend,
} from "recharts";

interface ChartPoint {
  date: string;
  close: number;
}

interface PriceChartProps {
  /** Live chart series from the ML service — last N closing prices */
  data?: ChartPoint[];
  /** Current recommendation signal — used to mark the latest data point */
  signal?: "BUY" | "SELL" | "HOLD";
}

function computeSMA(prices: number[], period: number): (number | null)[] {
  return prices.map((_, i) => {
    if (i < period - 1) return null;
    const slice = prices.slice(i - period + 1, i + 1);
    return slice.reduce((a, b) => a + b, 0) / period;
  });
}

export function PriceChart({ data, signal }: PriceChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
        Run an analysis to view the price chart for the selected asset.
      </div>
    );
  }

  const prices = data.map((p) => p.close);
  const sma20 = computeSMA(prices, 20);
  const sma50 = computeSMA(prices, 50);

  // Historical SMA20/SMA50 crossover dots (hollow rings — market context)
  type CrossoverDot = {
    dateLabel: string;
    value: number;
    type: "BUY" | "SELL";
  };
  const crossoverDots: CrossoverDot[] = [];

  for (let i = 1; i < data.length; i++) {
    const p20 = sma20[i - 1];
    const p50 = sma50[i - 1];
    const c20 = sma20[i];
    const c50 = sma50[i];
    if (p20 !== null && p50 !== null && c20 !== null && c50 !== null) {
      if (p20 <= p50 && c20 > c50)
        crossoverDots.push({
          dateLabel: data[i].date.slice(5),
          value: data[i].close,
          type: "BUY",
        });
      else if (p20 >= p50 && c20 < c50)
        crossoverDots.push({
          dateLabel: data[i].date.slice(5),
          value: data[i].close,
          type: "SELL",
        });
    }
  }

  // Current model signal — always marked at the last data point (filled star)
  const lastPoint = data[data.length - 1];
  const modelDot =
    signal && signal !== "HOLD"
      ? {
          dateLabel: lastPoint.date.slice(5),
          value: lastPoint.close,
          type: signal,
        }
      : null;

  const chartData = data.map((p, i) => ({
    date: p.date.slice(5),
    close: p.close,
    sma20: sma20[i] !== null ? +sma20[i]!.toFixed(2) : undefined,
    sma50: sma50[i] !== null ? +sma50[i]!.toFixed(2) : undefined,
  }));

  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const pad = (max - min) * 0.05 || 1;

  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="date"
            stroke="hsl(var(--muted-foreground))"
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
            interval="preserveStartEnd"
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
            domain={[min - pad, max + pad]}
            tickFormatter={(v: number) => `$${v.toFixed(0)}`}
            width={60}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "var(--radius)",
              color: "hsl(var(--foreground))",
            }}
            formatter={(v: number, name: string) => [
              `$${v.toFixed(2)}`,
              name === "close"
                ? "Close"
                : name === "sma20"
                  ? "SMA 20"
                  : "SMA 50",
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, paddingTop: 4 }}
            formatter={(value) =>
              value === "close"
                ? "Close"
                : value === "sma20"
                  ? "SMA 20"
                  : "SMA 50"
            }
          />

          {/* Price line */}
          <Line
            type="monotone"
            dataKey="close"
            stroke="hsl(var(--chart-1))"
            strokeWidth={2}
            dot={false}
            name="close"
          />

          {/* SMA 20 */}
          <Line
            type="monotone"
            dataKey="sma20"
            stroke="#f59e0b"
            strokeWidth={1.5}
            strokeDasharray="5 3"
            dot={false}
            connectNulls
            name="sma20"
          />

          {/* SMA 50 */}
          <Line
            type="monotone"
            dataKey="sma50"
            stroke="#8b5cf6"
            strokeWidth={1.5}
            strokeDasharray="5 3"
            dot={false}
            connectNulls
            name="sma50"
          />

          {/* Historical SMA crossover dots — hollow rings for context */}
          {crossoverDots.map((dot, i) => (
            <ReferenceDot
              key={`xover-${i}`}
              x={dot.dateLabel}
              y={dot.value}
              r={5}
              fill="none"
              stroke={dot.type === "BUY" ? "#22c55e" : "#ef4444"}
              strokeWidth={2}
            />
          ))}

          {/* Current model recommendation — filled dot at latest price */}
          {modelDot && (
            <ReferenceDot
              x={modelDot.dateLabel}
              y={modelDot.value}
              r={8}
              fill={modelDot.type === "BUY" ? "#22c55e" : "#ef4444"}
              stroke="#fff"
              strokeWidth={2}
              label={{
                value: `▲ ${modelDot.type}`,
                position: modelDot.type === "BUY" ? "bottom" : "top",
                fontSize: 10,
                fill: modelDot.type === "BUY" ? "#22c55e" : "#ef4444",
                fontWeight: 700,
              }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
