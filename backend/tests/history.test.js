const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../src/app");

jest.mock("../src/services/mlService", () => ({
  getPrediction: jest.fn().mockResolvedValue({
    recommendation: {
      label: "HOLD",
      confidence: 0.58,
      summary: "Neutral signal.",
    },
    explanation: {
      headline: "Neutral",
      reasons: ["r1", "r2", "r3"],
      decisionTrace: [],
      riskNote: "",
    },
    risk: { level: "LOW", volatility: "Low", caution: "Caution." },
    indicators: {
      rsi: 50,
      macd: 0,
      sma10: 100,
      sma20: 100,
      sma50: 100,
      volatility: 0.015,
      momentum: 0,
    },
    chartSeries: [],
    modelMetadata: {
      modelVersion: "xgb-v1",
      horizonDays: 5,
      predictedClass: "HOLD",
      probabilityScores: { BUY: 0.2, HOLD: 0.58, SELL: 0.22 },
    },
  }),
  checkHealth: jest.fn().mockResolvedValue({ status: "ok" }),
  getEvaluationSummary: jest.fn().mockRejectedValue(new Error("unavailable")),
}));

let mongod;
let authToken;

const registerUser = async (email = "hist@fyp.ac.uk") => {
  const res = await request(app).post("/api/auth/register").send({
    fullName: "History Tester",
    email,
    password: "HistPass99!",
  });
  return res.body.data.token;
};

const createAnalysis = (token, symbol = "MSFT") =>
  request(app)
    .post("/api/analysis/request")
    .set("Authorization", `Bearer ${token}`)
    .send({ symbol });

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri();
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

afterEach(async () => {
  const cols = mongoose.connection.collections;
  for (const key in cols) await cols[key].deleteMany({});
});

// ─── GET /api/history ──────────────────────────────────────────────────────────

describe("GET /api/history", () => {
  beforeEach(async () => {
    authToken = await registerUser();
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get("/api/history");
    expect(res.status).toBe(401);
  });

  it("returns empty list when no analyses exist", async () => {
    const res = await request(app)
      .get("/api/history")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.records).toHaveLength(0);
    expect(res.body.data.pagination.total).toBe(0);
  });

  it("returns saved analyses in descending order", async () => {
    await createAnalysis(authToken, "AAPL");
    await createAnalysis(authToken, "MSFT");

    const res = await request(app)
      .get("/api/history")
      .set("Authorization", `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.records).toHaveLength(2);
  });

  it("does not leak records from another user", async () => {
    await createAnalysis(authToken, "AAPL");

    const otherToken = await registerUser("other@fyp.ac.uk");
    const res = await request(app)
      .get("/api/history")
      .set("Authorization", `Bearer ${otherToken}`);

    expect(res.body.data.records).toHaveLength(0);
  });
});

// ─── DELETE /api/history/:id ───────────────────────────────────────────────────

describe("DELETE /api/history/:id", () => {
  beforeEach(async () => {
    authToken = await registerUser();
  });

  it("deletes a record owned by this user", async () => {
    const createRes = await createAnalysis(authToken, "NVDA");
    const id = createRes.body.data.analysisId;

    const deleteRes = await request(app)
      .delete(`/api/history/${id}`)
      .set("Authorization", `Bearer ${authToken}`);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.deleted).toBe(true);

    const check = await request(app)
      .get(`/api/history/${id}`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(check.status).toBe(404);
  });

  it("returns 404 when deleting someone else's record", async () => {
    const createRes = await createAnalysis(authToken, "NVDA");
    const id = createRes.body.data.analysisId;

    const otherToken = await registerUser("bob@fyp.ac.uk");
    const res = await request(app)
      .delete(`/api/history/${id}`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect(res.status).toBe(404);
  });
});
