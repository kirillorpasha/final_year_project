# Explainable Financial Advisor Bot

> Final Year Project — Full-stack AI-powered investment recommendation system with explainability, backtesting, and walk-forward evaluation.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Repository Structure](#2-repository-structure)
3. [Quick Start](#3-quick-start)
4. [Environment Variables](#4-environment-variables)
5. [Frontend](#5-frontend)
6. [Node.js API Backend](#6-nodejs-api-backend)
7. [Python ML Service](#7-python-ml-service)
8. [ML Pipeline Details](#8-ml-pipeline-details)
9. [API Reference](#9-api-reference)
10. [Testing](#10-testing)
11. [Academic Notes & Limitations](#11-academic-notes--limitations)

---

## 1. Architecture Overview

```
┌─────────────────────────────────────────┐
│              React Frontend             │
│  (Vite + TypeScript + Tailwind + shadcn)│
│          localhost:8080                 │
└─────────────────┬───────────────────────┘
                  │ HTTPS / REST
┌─────────────────▼───────────────────────┐
│         Node.js Express API             │
│  JWT Auth · MongoDB · Request Routing   │
│          localhost:3000                 │
└──────────────┬──────────────────────────┘
               │ HTTP (internal)
┌──────────────▼──────────────────────────┐
│          Python FastAPI ML Service      │
│  XGBoost · yfinance · backtesting.py   │
│          localhost:8000                 │
└─────────────────────────────────────────┘
               │
         ┌─────▼─────┐
         │  MongoDB   │
         │  (local /  │
         │  Atlas)    │
         └───────────┘
```

All three services run independently and communicate via REST. The Node.js backend acts as the API gateway; the React frontend never calls the Python service directly.

---

## 2. Repository Structure

```
project_coding/
├── frontend/               # React + Vite SPA
├── backend/                # Node.js + Express API gateway
│   ├── src/
│   │   ├── config/         # env.js, db.js
│   │   ├── controllers/    # authController, analysisController, …
│   │   ├── middleware/     # auth, errorHandler, validate
│   │   ├── models/         # Mongoose schemas (User, Analysis, …)
│   │   ├── routes/         # Express routers (analysis, auth, history, prices, …)
│   │   ├── services/       # mlService (axios proxy to Python)
│   │   ├── utils/          # apiResponse, constants
│   │   ├── app.js          # Express app factory
│   │   └── server.js       # MongoDB connect + listen
│   └── tests/              # Jest + SuperTest integration tests
└── python_service/         # FastAPI ML service
    ├── app/
    │   ├── evaluation/     # metrics.py, historical.py
    │   ├── models/         # Pydantic v2 schemas
    │   ├── routes/         # FastAPI routers
    │   ├── services/       # data, feature, model, recommendation, …
    │   ├── training/       # trainer.py, walk_forward.py
    │   ├── utils/          # constants.py, helpers.py
    │   └── main.py         # FastAPI app + router registration
    ├── artifacts/          # saved model artifacts (git-ignored)
    ├── scripts/            # train_model.py, run_backtest.py
    └── tests/              # pytest unit tests
```

---

## 3. Quick Start

### Prerequisites

| Tool      | Minimum Version          |
| --------- | ------------------------ |
| Node.js   | 20 LTS                   |
| npm / bun | any recent               |
| Python    | 3.11                     |
| MongoDB   | 6.0 (local) or Atlas URI |

### Step 1 — Clone and install dependencies

```bash
# Frontend
cd frontend
npm install        # or: bun install

# Backend
cd ../backend
npm install

# Python ML service
cd ../python_service
pip install -r requirements.txt
```

### Step 2 — Configure environment files

```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env — set MONGO_URI and JWT_SECRET at minimum

# Python service
cp python_service/.env.example python_service/.env
# Defaults work out of the box for local development
```

### Step 3 — Train the ML model (first run only)

```bash
cd python_service
python scripts/train_model.py
# This downloads ~8 years of daily OHLCV data for 10 US tickers,
# trains an XGBoost classifier, and saves artifacts to python_service/artifacts/
# Expected duration: 5–15 minutes depending on internet speed and hardware.
```

### Step 4 — Start all three services

**Terminal 1 — Python ML service:**

```bash
cd python_service
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Terminal 2 — Node.js backend:**

```bash
cd backend
npm run dev
```

**Terminal 3 — React frontend:**

```bash
cd frontend
npm run dev    # or: bun dev
```

Open **http://localhost:8080** in your browser.

> **Default demo account** — `demo@finbot.ac.uk` / `password123`  
> Register a new account via the `/register` page or use the demo credentials above.

---

## 4. Environment Variables

### `backend/.env`

| Variable             | Required       | Default                 | Description                             |
| -------------------- | -------------- | ----------------------- | --------------------------------------- |
| `PORT`               | No             | `3000`                  | Express server port                     |
| `MONGO_URI`          | **Yes (prod)** | —                       | MongoDB connection string               |
| `JWT_SECRET`         | **Yes**        | —                       | Secret key for JWT signing (≥ 32 chars) |
| `JWT_EXPIRES_IN`     | No             | `7d`                    | JWT expiry duration                     |
| `PYTHON_SERVICE_URL` | No             | `http://localhost:8000` | Python ML service base URL              |
| `NODE_ENV`           | No             | `development`           | `development` / `test` / `production`   |
| `FRONTEND_ORIGIN`    | No             | —                       | CORS allowed origin in production       |

### `python_service/.env`

| Variable    | Required | Default | Description          |
| ----------- | -------- | ------- | -------------------- |
| `PORT`      | No       | `8000`  | Uvicorn port         |
| `LOG_LEVEL` | No       | `INFO`  | Python logging level |

---

## 5. Frontend

- Built with **React 18 + TypeScript + Vite**
- UI components from **shadcn/ui** (Radix + Tailwind)
- Pages: Landing, Dashboard, Explainability, Evaluation, History, About, Workplan, Login, Register, Profile
- Auth: JWT stored in `fin_advisor_token` localStorage key; `AuthContext` provider; `ProtectedRoute` guard
- Demo credentials: `demo@finbot.ac.uk` / `password123`

```bash
cd frontend
npm run dev      # development server
npm run build    # production build → dist/
npm run lint     # ESLint checks
```

---

## 6. Node.js API Backend

### Tech Stack

- Express 4 · Mongoose 8 · bcryptjs · jsonwebtoken · express-validator

### Key design decisions

- `app.js` exports the Express app without connecting to MongoDB, enabling clean test isolation with in-memory MongoDB.
- JWT payload is `{ sub: userId }` only — no PII in the token.
- All validation is done with `express-validator` rules before controllers are invoked.
- The ML service proxy (`mlService.js`) has a 120-second timeout to accommodate training calls.

### Running

```bash
npm run dev    # nodemon hot-reload
npm start      # production
npm test       # Jest integration tests
```

---

## 7. Python ML Service

### Tech Stack

- FastAPI · Pydantic v2 · XGBoost 2 · scikit-learn · yfinance · backtesting.py

### Endpoints

| Method | Path                  | Description                                   |
| ------ | --------------------- | --------------------------------------------- |
| `GET`  | `/health`             | Liveness + model-loaded status                |
| `POST` | `/train`              | Trigger full training pipeline                |
| `POST` | `/predict`            | Generate recommendation for one asset         |
| `GET`  | `/evaluation/summary` | Evaluation metrics from the latest run        |
| `GET`  | `/model/info`         | Artifact metadata                             |
| `GET`  | `/prices`             | Batch current prices — `?symbols=AAPL,TSLA,…` |

### Running

```bash
uvicorn app.main:app --reload --port 8000
```

Interactive API docs available at **http://localhost:8000/docs**.

---

## 8. ML Pipeline Details

### Asset Universe (10 US tickers)

| Symbol | Name              |
| ------ | ----------------- |
| AAPL   | Apple Inc.        |
| MSFT   | Microsoft Corp.   |
| GOOGL  | Alphabet Inc.     |
| AMZN   | Amazon.com Inc.   |
| TSLA   | Tesla Inc.        |
| JPM    | JPMorgan Chase    |
| JNJ    | Johnson & Johnson |
| XOM    | Exxon Mobil       |
| SPY    | S&P 500 ETF       |
| GLD    | Gold ETF          |

### Feature Engineering (16 features)

| Feature              | Description                           |
| -------------------- | ------------------------------------- |
| `daily_return`       | Daily percentage change in Close      |
| `return_5d`          | 5-day rolling return                  |
| `return_10d`         | 10-day rolling return                 |
| `sma_10`             | 10-day Simple Moving Average          |
| `sma_20`             | 20-day Simple Moving Average          |
| `sma_50`             | 50-day Simple Moving Average          |
| `ema_12`             | 12-day Exponential Moving Average     |
| `ema_26`             | 26-day Exponential Moving Average     |
| `macd`               | MACD (EMA12 − EMA26)                  |
| `rsi_14`             | 14-day Relative Strength Index        |
| `rolling_volatility` | 20-day annualised volatility          |
| `bollinger_position` | Position within Bollinger Bands [0,1] |
| `volume_change`      | Volume percentage change              |
| `momentum_5d`        | 5-day price momentum                  |
| `distance_to_sma20`  | (Close − SMA20) / SMA20               |
| `distance_to_sma50`  | (Close − SMA50) / SMA50               |

### Target Labelling

Forward 5-day return thresholds:

- **BUY**: return ≥ +1.5%
- **SELL**: return ≤ −1.5%
- **HOLD**: everything else

### Data Split (no shuffling — temporal integrity is critical)

| Split                       | Date Range              |
| --------------------------- | ----------------------- |
| Train                       | 2016-01-01 → 2022-01-01 |
| Validation (early stopping) | 2022-01-01 → 2023-01-01 |
| Test (held out)             | 2023-01-01 → present    |

### Model Configuration

```
XGBClassifier(
    objective       = "multi:softprob",
    num_class       = 3,
    n_estimators    = 500,
    max_depth       = 6,
    learning_rate   = 0.05,
    subsample       = 0.8,
    colsample_bytree= 0.8,
    min_child_weight= 5,
    early_stopping_rounds = 50,   # stops on val log-loss
)
```

### Hybrid Recommendation Logic

1. **Uncertainty floor**: if max probability ≤ 0.35 → **HOLD** (calibrated for 3-class baseline of ~33.3%)
2. **Volatility override**: if annualised vol > 5.5% → **HOLD** (risk management)
3. **BUY**: XGBoost P(BUY) ≥ 0.40 AND SMA10 > SMA20 (trend confirmation)
4. **SELL**: XGBoost P(SELL) ≥ 0.40 AND SMA10 < SMA20 (trend confirmation)
5. **Fallback**: **HOLD**

> **Note on confidence**: The model achieves ~39.7% accuracy on held-out data. Realistic confidence scores fall in the 34–47% range — this is correct for a 3-class classifier; a random baseline would score ~33.3%.

### Walk-Forward Evaluation (4 windows)

| Window | Train Period | Test Period |
| ------ | ------------ | ----------- |
| 1      | 2016 → 2019  | 2020        |
| 2      | 2016 → 2020  | 2021        |
| 3      | 2016 → 2021  | 2022        |
| 4      | 2016 → 2022  | 2023        |

Each window trains a fresh XGBoost model (n_estimators=300) to measure temporal stability.

### Backtesting

Uses **backtesting.py** with a custom `FinBotStrategy`:

- Signal mapping: BUY→+1, HOLD→0, SELL→−1
- Compares strategy equity curve against buy-and-hold on SPY over the test period
- Reports: total return, Sharpe ratio, max drawdown, number of trades, win rate

---

## 9. API Reference

### Authentication

All endpoints under `/api/analysis` and `/api/history` require:

```
Authorization: Bearer <jwt_token>
```

### Auth Endpoints

```
POST /api/auth/register   { fullName, email, password }  → { token, user }
POST /api/auth/login      { email, password }            → { token, user }
GET  /api/auth/me                                        → { user }
```

### Analysis Endpoints

```
POST /api/analysis/request   { symbol }   → Full analysis payload (saved to DB)
GET  /api/analysis/result/:id             → Single analysis record
```

### History Endpoints

```
GET    /api/history           ?symbol=AAPL&page=1   → Paginated list
GET    /api/history/:id                             → Single record
DELETE /api/history/:id                             → Delete record
```

### Evaluation Endpoints (public)

```
GET /api/evaluation/summary              → Model metrics + backtest
GET /api/evaluation/logic-tests          → Hardcoded logic test results
GET /api/evaluation/historical-outcomes  → Per-trade outcome records
GET /api/evaluation/objectives-mapping   → FYP objectives mapping
```

### Health

```
GET /api/health   → { status, database, pythonService }
```

### Prices Endpoint (authenticated)

```
GET /api/prices?symbols=AAPL,TSLA,MSFT   → { AAPL: 249.94, TSLA: 392.78, MSFT: 415.10 }
```

Fetches the latest closing price for each requested symbol from yfinance in a single batch call. Used by the History page to display live current prices and compute trade outcomes.

---

## 10. Testing

### Node.js Backend Tests

```bash
cd backend
npm test
```

Tests use **mongodb-memory-server** (in-process MongoDB) and mock the Python ML service. Coverage includes:

- Auth: register, login, duplicate detection, JWT validation, `/me` endpoint
- Analysis: symbol validation, ownership, all 10 tickers
- History: pagination, user isolation, delete ownership
- Protected routes: 401 without token, public routes accessible

### Python ML Service Tests

```bash
cd python_service
pytest -v
```

Test modules:

- `test_data_pipeline.py` — `_clean`, `get_chart_series`
- `test_feature_engineering.py` — all 16 columns, label logic, `build_training_dataset`
- `test_model.py` — save/load cycle, `predict_proba` shape and values
- `test_recommendation.py` — hybrid logic cases, `assess_risk`

All Python tests are **offline** (no yfinance calls) using synthetic data.

---

## 11. Academic Notes & Limitations

### What this system demonstrates for a FYP

- **Real data ingestion**: Live OHLCV data via yfinance (not synthetic)
- **Reproducible ML pipeline**: Fixed random seed, time-based split preserving temporal order
- **Explainability**: Rule-based decision trace and indicator-driven natural language reasons (SHAP-style without the library dependency)
- **Evaluation rigour**: Walk-forward evaluation, held-out test set, directional accuracy metric
- **System integration**: Three-tier architecture with JWT auth, MongoDB persistence, REST APIs

### Known Limitations

1. **Label quality**: The BUY/HOLD/SELL threshold (`±1.5% in 5 days`) is a simplification; real investment labels require risk-adjusted returns.
2. **Single model**: One XGBoost model trained on pooled multi-asset data. Per-asset specialised models would likely perform better.
3. **No SHAP**: SHAP values require the trained model at inference time; the current explainability is rule-based over indicator values.
4. **Outcome horizon**: Trade outcomes are computed after a 5-day forward window (~7 calendar days). Same-day entry and current prices are identical by design — divergence occurs over subsequent trading sessions.
5. **OpenAI dependency**: GPT-4o explanations are optional. Without an API key the system falls back to deterministic rule-based text silently.
6. **Synchronous training endpoint**: `POST /train` blocks for several minutes. A production system would use a task queue (Celery / RQ).
7. **Mock auth in frontend**: The demo login uses a client-side mock; the real JWT auth system is in the Node.js backend.
8. **No live paper trading**: The backtesting comparison uses historical data only; there is no live order routing.
9. **Data survivorship bias**: yfinance provides only currently-listed tickers; historically delisted stocks are excluded.

### Suggested Citation

If referencing this system in academic writing:

> "The recommendation pipeline employs an XGBoost multi-class classifier (Chen & Guestrin, 2016) trained on 16 technical indicators derived from daily OHLCV data. Temporal integrity is maintained through a strict time-based train/validation/test split (2016–2021 / 2022 / 2023–present) with no cross-contamination. Walk-forward evaluation over four expanding windows demonstrates consistent directional accuracy above the random-chance baseline."
