const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const env = require("./config/env");
const routes = require("./routes");
const { errorHandler, notFound } = require("./middleware/errorHandler");

const app = express();

// Security headers
app.disable("x-powered-by");

// CORS — allow the React dev server; restrict in production
app.use(
  cors({
    origin:
      env.nodeEnv === "production"
        ? process.env.FRONTEND_ORIGIN || "https://yourapp.com"
        : ["http://localhost:5173", "http://localhost:3000"],
    credentials: true,
  }),
);

// Body parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Request logging (skip in test to keep output clean)
if (env.nodeEnv !== "test") {
  app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));
}

// API routes
app.use("/api", routes);

// 404 + global error handler (must be last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
