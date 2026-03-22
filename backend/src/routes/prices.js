const { Router } = require("express");
const { protect } = require("../middleware/auth");
const mlService = require("../services/mlService");
const response = require("../utils/apiResponse");

const router = Router();

router.use(protect);

// GET /api/prices?symbols=AAPL,TSLA,MSFT
router.get("/", async (req, res, next) => {
  try {
    const symbols = String(req.query.symbols || "")
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

    if (symbols.length === 0) {
      return response.error(res, "symbols query param is required", 400);
    }

    const prices = await mlService.getBatchPrices(symbols);
    return response.success(res, prices);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
