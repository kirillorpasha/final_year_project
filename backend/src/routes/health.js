const { Router } = require("express");
const mongoose = require("mongoose");
const mlService = require("../services/mlService");

const router = Router();

router.get("/", async (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatus =
    ["disconnected", "connected", "connecting", "disconnecting"][dbState] ??
    "unknown";

  let pythonStatus = "unreachable";
  try {
    await mlService.checkHealth();
    pythonStatus = "healthy";
  } catch (_) {
    pythonStatus = "unreachable";
  }

  res.json({
    success: true,
    data: {
      status: "ok",
      service: "finbot-backend",
      uptime: Math.floor(process.uptime()),
      database: dbStatus,
      pythonService: pythonStatus,
      timestamp: new Date().toISOString(),
    },
  });
});

module.exports = router;
