const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../src/app");

let mongod;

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

describe("Protected routes — no token", () => {
  const protectedRoutes = [
    { method: "post", path: "/api/analysis/request" },
    { method: "get", path: "/api/analysis/result/507f1f77bcf86cd799439011" },
    { method: "get", path: "/api/history" },
    { method: "get", path: "/api/history/507f1f77bcf86cd799439011" },
    { method: "delete", path: "/api/history/507f1f77bcf86cd799439011" },
    { method: "get", path: "/api/auth/me" },
  ];

  protectedRoutes.forEach(({ method, path }) => {
    it(`${method.toUpperCase()} ${path} returns 401`, async () => {
      const res = await request(app)[method](path);
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});

describe("Public routes — accessible without token", () => {
  it("GET /api/health returns 200", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("ok");
  });

  it("GET /api/evaluation/logic-tests returns 200", async () => {
    const res = await request(app).get("/api/evaluation/logic-tests");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.logicTests)).toBe(true);
  });

  it("GET /api/evaluation/objectives-mapping returns 200", async () => {
    const res = await request(app).get("/api/evaluation/objectives-mapping");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.objectivesMapping)).toBe(true);
  });

  it("GET /unknown-route returns 404", async () => {
    const res = await request(app).get("/this/does/not/exist");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
