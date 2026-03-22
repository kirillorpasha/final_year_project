require("dotenv").config();

// In test mode allow placeholder MONGO_URI (each test connects its own instance).
const required =
  process.env.NODE_ENV === "test"
    ? ["JWT_SECRET"]
    : ["MONGO_URI", "JWT_SECRET"];

const missing = required.filter((k) => !process.env[k]);
if (missing.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missing.join(", ")}`,
  );
}

module.exports = {
  port: parseInt(process.env.PORT || "5000", 10),
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/finbot",
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  pythonServiceUrl: process.env.PYTHON_SERVICE_URL || "http://localhost:8000",
  nodeEnv: process.env.NODE_ENV || "development",
};
