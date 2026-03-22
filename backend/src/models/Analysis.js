const mongoose = require("mongoose");

const decisionTraceStepSchema = new mongoose.Schema(
  {
    step: Number,
    phase: String,
    label: String,
    detail: String,
    outcome: String,
  },
  { _id: false },
);

const indicatorsSchema = new mongoose.Schema(
  {
    rsi: Number,
    macd: Number,
    sma10: Number,
    sma20: Number,
    sma50: Number,
    volatility: Number,
    momentum: Number,
  },
  { _id: false },
);

const modelMetadataSchema = new mongoose.Schema(
  {
    modelVersion: String,
    horizonDays: Number,
    predictedClass: String,
    probabilityScores: {
      BUY: Number,
      HOLD: Number,
      SELL: Number,
    },
  },
  { _id: false },
);

const chartPointSchema = new mongoose.Schema(
  { date: String, close: Number },
  { _id: false },
);

const analysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    assetSymbol: { type: String, required: true, uppercase: true },
    assetName: { type: String, required: true },
    timeframe: { type: String, default: "daily" },
    horizonDays: { type: Number, default: 5 },
    generatedAt: { type: Date, default: Date.now },

    // Recommendation
    recommendationLabel: {
      type: String,
      enum: ["BUY", "HOLD", "SELL"],
      required: true,
    },
    confidenceScore: { type: Number, min: 0, max: 1, required: true },
    recommendationSummary: String,

    // Explanation
    explanationHeadline: String,
    explanationReasons: [String],
    decisionTrace: [decisionTraceStepSchema],
    riskLevel: { type: String, enum: ["LOW", "MEDIUM", "HIGH"] },
    riskVolatility: String,
    riskCaution: String,

    // Entry price at time of analysis (last close in chartSeries)
    entryPrice: { type: Number, default: null },

    // Technical indicators snapshot
    indicators: indicatorsSchema,

    // Chart series (last N closing prices)
    chartSeries: [chartPointSchema],

    // Model metadata
    modelMetadata: modelMetadataSchema,
  },
  { timestamps: true },
);

// Index for fast user-history queries
analysisSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Analysis", analysisSchema);
