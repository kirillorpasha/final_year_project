const { body } = require("express-validator");
const Analysis = require("../models/Analysis");
const mlService = require("../services/mlService");
const {
  ASSET_UNIVERSE,
  VALID_SYMBOLS,
  DEFAULT_HORIZON_DAYS,
} = require("../utils/constants");
const response = require("../utils/apiResponse");

const requestRules = [
  body("symbol")
    .trim()
    .toUpperCase()
    .notEmpty()
    .withMessage("Asset symbol is required")
    .isIn(VALID_SYMBOLS)
    .withMessage(`Symbol must be one of: ${VALID_SYMBOLS.join(", ")}`),
  body("horizonDays")
    .optional()
    .isInt({ min: 1, max: 30 })
    .withMessage("horizonDays must be an integer between 1 and 30"),
];

// POST /api/analysis/request  [protected]
const requestAnalysis = async (req, res, next) => {
  try {
    const symbol = req.body.symbol.toUpperCase();
    const assetName = ASSET_UNIVERSE[symbol];
    const horizonDays = req.body.horizonDays ?? DEFAULT_HORIZON_DAYS;

    // Call the Python ML service
    let mlResult;
    try {
      mlResult = await mlService.getPrediction({
        symbol,
        assetName,
        horizonDays,
      });
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        err.message ||
        "ML service unavailable. Ensure the Python service is running and the model is trained.";
      return response.error(res, msg, 503);
    }

    // Python service returns a flat response — map to nested shape for storage and frontend.
    const recommendation = {
      label: mlResult.recommendationLabel,
      confidence: mlResult.confidenceScore,
      summary: mlResult.explanationHeadline,
    };
    const explanation = {
      headline: mlResult.explanationHeadline,
      reasons: mlResult.explanationReasons || [],
      decisionTrace: mlResult.decisionTrace || [],
    };
    const risk = {
      level: mlResult.riskLevel,
      volatility: mlResult.riskDetail?.volatility || "N/A",
      maxDrawdown: mlResult.riskDetail?.maxDrawdown || "N/A",
      sharpe: mlResult.riskDetail?.sharpe ?? 0,
      caution: mlResult.riskDetail?.caution || "",
    };

    // Persist to MongoDB
    const analysis = await Analysis.create({
      userId: req.user._id,
      assetSymbol: symbol,
      assetName,
      horizonDays,
      generatedAt: new Date(),

      recommendationLabel: recommendation.label,
      confidenceScore: recommendation.confidence,
      recommendationSummary: recommendation.summary,

      explanationHeadline: explanation.headline,
      explanationReasons: explanation.reasons,
      decisionTrace: explanation.decisionTrace,
      riskLevel: risk.level,
      riskVolatility: risk.volatility,
      riskCaution: risk.caution,

      indicators: mlResult.indicators,
      chartSeries: mlResult.chartSeries || [],
      modelMetadata: mlResult.modelMetadata,
      entryPrice:
        Array.isArray(mlResult.chartSeries) && mlResult.chartSeries.length > 0
          ? mlResult.chartSeries[mlResult.chartSeries.length - 1].close
          : null,
    });

    return response.created(res, {
      analysisId: analysis._id,
      asset: { symbol, name: assetName },
      recommendation,
      explanation,
      risk,
      indicators: mlResult.indicators,
      chartSeries: mlResult.chartSeries || [],
      generatedAt: analysis.generatedAt,
      modelMetadata: mlResult.modelMetadata,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/analysis/result/:id  [protected]
const getResult = async (req, res, next) => {
  try {
    const analysis = await Analysis.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!analysis) {
      return response.notFound(res, "Analysis not found");
    }

    return response.success(res, analysis);
  } catch (err) {
    next(err);
  }
};

module.exports = { requestAnalysis, getResult, requestRules };
