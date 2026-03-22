const ASSET_UNIVERSE = {
  AAPL: "Apple Inc.",
  MSFT: "Microsoft Corporation",
  NVDA: "NVIDIA Corporation",
  GOOGL: "Alphabet Inc.",
  AMZN: "Amazon.com Inc.",
  META: "Meta Platforms Inc.",
  TSLA: "Tesla Inc.",
  JPM: "JPMorgan Chase & Co.",
  XOM: "Exxon Mobil Corporation",
  SPY: "SPDR S&P 500 ETF Trust",
};

const VALID_SYMBOLS = Object.keys(ASSET_UNIVERSE);

const RECOMMENDATION_LABELS = ["BUY", "HOLD", "SELL"];

const RISK_LEVELS = ["LOW", "MEDIUM", "HIGH"];

const DEFAULT_HORIZON_DAYS = 5;

const HISTORY_PAGE_SIZE = 20;

module.exports = {
  ASSET_UNIVERSE,
  VALID_SYMBOLS,
  RECOMMENDATION_LABELS,
  RISK_LEVELS,
  DEFAULT_HORIZON_DAYS,
  HISTORY_PAGE_SIZE,
};
