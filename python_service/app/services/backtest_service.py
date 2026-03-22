"""
Backtesting service using the backtesting.py library.

Evaluates the ML recommendation strategy against a buy-and-hold baseline
over the test period.  The strategy is intentionally simple:
  • Enter a long position when the model signals BUY
  • Close the position when the model signals SELL
  • Do nothing on HOLD

This provides a concrete, auditable performance comparison for the report.
"""

from __future__ import annotations

import logging
from typing import Any

import pandas as pd
from backtesting import Backtest, Strategy

logger = logging.getLogger(__name__)


class FinBotStrategy(Strategy):
    """Simple long-only ML signal strategy compatible with backtesting.py."""

    def init(self) -> None:
        # No indicator computation needed; signals are pre-loaded into the DataFrame.
        pass

    def next(self) -> None:
        # self.data.Signal[-1] is the most recently available signal value
        sig = self.data.Signal[-1]
        if sig == 1.0 and not self.position:
            self.buy()
        elif sig == -1.0 and self.position:
            self.position.close()


def run_backtest(
    ohlcv_df: pd.DataFrame,
    signal_series: pd.Series,
    cash: float = 10_000.0,
    commission: float = 0.002,
) -> dict[str, Any]:
    """
    Run a backtesting.py simulation.

    Parameters
    ----------
    ohlcv_df      : DataFrame with columns Open, High, Low, Close, Volume
                    (must use capital letters) and DatetimeIndex.
    signal_series : Series with the same index as ohlcv_df.
                    Values: "BUY" → 1, "HOLD" → 0, "SELL" → -1.
    cash          : Starting portfolio cash.
    commission    : Per-trade commission as a fraction (0.002 = 0.2 %).

    Returns
    -------
    dict with strategy and buy-and-hold performance metrics.
    """
    data = ohlcv_df[["Open", "High", "Low", "Close", "Volume"]].copy()

    # Map string signals to numeric
    signal_map = {"BUY": 1.0, "HOLD": 0.0, "SELL": -1.0}
    numeric_signals = signal_series.map(signal_map).fillna(0.0)
    data["Signal"] = numeric_signals.reindex(data.index).fillna(0.0)

    # Remove rows where any OHLCV column is NaN
    data = data.dropna(subset=["Open", "High", "Low", "Close"])

    # Ensure timezone-naive index (backtesting.py requirement)
    if data.index.tz is not None:
        data.index = data.index.tz_localize(None)

    try:
        bt = Backtest(
            data, FinBotStrategy,
            cash=cash,
            commission=commission,
            exclusive_orders=True,
            finalize_trades=True,   # close open positions at end so stats are complete
        )
        stats = bt.run()

        strategy_return = float(stats.get("Return [%]", 0.0))
        sharpe = float(stats.get("Sharpe Ratio", 0.0))
        max_dd = float(stats.get("Max. Drawdown [%]", 0.0))
        num_trades = int(stats.get("# Trades", 0))
        win_rate = float(stats.get("Win Rate [%]", 0.0)) if num_trades > 0 else 0.0
    except Exception as exc:
        logger.warning(f"Backtesting failed: {exc}. Returning zero metrics.")
        strategy_return = sharpe = max_dd = win_rate = 0.0
        num_trades = 0

    # Buy-and-hold return over the same period (percentage)
    bah_return = (
        (data["Close"].iloc[-1] - data["Close"].iloc[0]) / data["Close"].iloc[0] * 100
        if len(data) > 1
        else 0.0
    )

    return {
        "strategyReturn": round(strategy_return, 2),
        "buyHoldReturn": round(bah_return, 2),
        "sharpeRatio": round(sharpe, 3),
        "maxDrawdown": round(abs(max_dd), 2),
        "numTrades": num_trades,
        "winRate": round(win_rate, 1),
        "testPeriodStart": str(data.index[0].date()) if len(data) else "N/A",
        "testPeriodEnd": str(data.index[-1].date()) if len(data) else "N/A",
    }
