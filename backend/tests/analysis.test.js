const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../src/app");

// Mock the Python ML service so tests are fully self-contained
jest.mock("../src/services/mlService", () => ({
  getPrediction: jest.fn().mockResolvedValue({
    recommendation: {
      label: "BUY",
      confidence: 0.72,
      summary:
        "Bullish short-horizon signal supported by model and technical confirmation.",
    },
    explanation: {
      headline: "Positive short-term outlook",
      reasons: [
        "RSI is in a bullish range",
        "SMA10 is above SMA20",
        "MACD confirms positive momentum",
      ],
      decisionTrace: [
        {
          step: 1,
          phase: "signal",
          label: "Model probability",
          detail: "BUY prob 0.72",
          outcome: "pass",
        },
      ],
      riskNote: "Moderate volatility present.",
    },
    risk: {
      level: "MEDIUM",
      volatility: "Moderate",
      caution: "Test caution statement.",
    },
    indicators: {
      rsi: 55.2,
      macd: 1.34,
      sma10: 172.5,
      sma20: 170.1,
      sma50: 168.0,
      volatility: 0.021,
      momentum: 0.015,
    },
    chartSeries: [{ date: "2025-01-01", close: 170.0 }],
    modelMetadata: {
      modelVersion: "xgb-v1",
      horizonDays: 5,
      predictedClass: "BUY",
      probabilityScores: { BUY: 0.72, HOLD: 0.18, SELL: 0.1 },
    },
  }),
  checkHealth: jest.fn().mockResolvedValue({ status: "ok" }),
  getEvaluationSummary: jest.fn().mockRejectedValue(new Error("not available")),
}));

let mongod;
let authToken;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri();
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }
  // Register a user and get their token
  const res = await request(app).post("/api/auth/register").send({
    fullName: "Test Analyst",
    email: "analyst@fyp.ac.uk",
    password: "AnalystPass99",
  });
  authToken = res.body.data.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

afterEach(async () => {
  jest.clearAllMocks();
  const cols = mongoose.connection.collections;
  for (const key in cols) await cols[key].deleteMany({});
  // Re-register user after each clean
  const res = await request(app).post("/api/auth/register").send({
    fullName: "Test Analyst",
    email: "analyst@fyp.ac.uk",
    password: "AnalystPass99",
  });
  authToken = res.body.data.token;
});

// ─── POST /api/analysis/request ───────────────────────────────────────────────

describe("POST /api/analysis/request", () => {
  it("returns 401 without token", async () => {
    const res = await request(app)
      .post("/api/analysis/request")
      .send({ symbol: "AAPL" });
    expect(res.status).toBe(401);
  });

  it("returns 422 for missing symbol", async () => {
    const res = await request(app)
      .post("/api/analysis/request")
      .set("Authorization", `Bearer ${authToken}`)
      .send({});
    expect(res.status).toBe(422);
  });

  it("returns 422 for invalid symbol", async () => {
    const res = await request(app)
      .post("/api/analysis/request")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ symbol: "INVALID" });
    expect(res.status).toBe(422);
  });

  it("returns 201 with valid symbol and persists to DB", async () => {
    const res = await request(app)
      .post("/api/analysis/request")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ symbol: "AAPL" });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.asset.symbol).toBe("AAPL");
    expect(res.body.data.recommendation.label).toBe("BUY");
    expect(typeof res.body.data.analysisId).toBe("string");
    expect(res.body.data.indicators.rsi).toBeDefined();
  });

  it("returns 201 for all valid tickers", async () => {
    const tickers = ["MSFT", "NVDA", "GOOGL", "SPY"];
    for (const symbol of tickers) {
      const res = await request(app)
        .post("/api/analysis/request")
        .set("Authorization", `Bearer ${authToken}`)
        .send({ symbol });
      expect(res.status).toBe(201);
    }
  });
});

// ─── GET /api/analysis/result/:id ─────────────────────────────────────────────

describe("GET /api/analysis/result/:id", () => {
  it("retrieves a saved analysis by ID", async () => {
    const createRes = await request(app)
      .post("/api/analysis/request")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ symbol: "AAPL" });

    const id = createRes.body.data.analysisId;

    const res = await request(app)
      .get(`/api/analysis/result/${id}`)
      .set("Authorization", `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(id);
  });

  it("returns 404 for unknown ID", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .get(`/api/analysis/result/${fakeId}`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(404);
  });
});
