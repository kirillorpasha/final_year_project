# Financial Advisor Bot - Prototype

A high-fidelity prototype of an AI-based decision-support tool for financial trading recommendations, built as a Final Year Project demo.

## Features

- **Explainable Recommendations**: BUY/HOLD/SELL signals with clear reasoning based on technical indicators
- **Risk Metrics**: Volatility, max drawdown, and Sharpe ratio analysis
- **Walk-Forward Evaluation**: Rigorous backtesting methodology with per-window metrics
- **Interactive Dashboard**: Configure settings and generate recommendations
- **Full Transparency**: Detailed explanations of the decision-making process

## Tech Stack

- React 18 with TypeScript
- React Router for navigation
- TailwindCSS for styling
- Recharts for data visualization
- shadcn/ui component library

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:8080`

## Project Structure

```
src/
├── components/       # Reusable UI components
├── data/            # Mock JSON data files
├── pages/           # Page components
│   ├── Landing.tsx      # Home page with hero and features
│   ├── Dashboard.tsx    # Main trading dashboard
│   ├── Evaluation.tsx   # Walk-forward backtest results
│   ├── Explainability.tsx # How recommendations work
│   ├── Workplan.tsx     # Project timeline
│   └── About.tsx        # Project info and references
└── lib/             # Utility functions
```

## Mock Data

All data is simulated for demonstration purposes:

- `assets.json` - Available trading assets
- `recommendationSamples.json` - Sample BUY/HOLD/SELL recommendations
- `backtestOverall.json` - Overall backtest metrics
- `walkForwardWindows.json` - Per-window evaluation data
- `priceSeries.json` - Historical price data with MA overlays
- `signalTimeline.json` - Recent signal history

## Important Disclaimers

⚠️ **Educational Purpose Only**: This is a university project for academic demonstration.

⚠️ **Not Financial Advice**: Nothing in this application constitutes financial, investment, or trading advice.

⚠️ **Mock Data**: All data is simulated. Performance metrics do not reflect actual trading results.

## License

This project is for educational purposes only.
