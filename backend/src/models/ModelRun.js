const mongoose = require("mongoose");

const modelRunSchema = new mongoose.Schema(
  {
    modelVersion: { type: String, required: true },
    trainingDate: { type: Date, default: Date.now },
    assetUniverse: [String],
    featureList: [String],
    trainWindow: String,
    validationWindow: String,
    testWindow: String,
    metrics: {
      accuracy: Number,
      precision: Number,
      recall: Number,
      f1Score: Number,
      confusionMatrix: [[Number]],
      classCounts: {
        BUY: Number,
        HOLD: Number,
        SELL: Number,
      },
      directionalMatchRate: Number,
      perClassMetrics: mongoose.Schema.Types.Mixed,
    },
    walkForwardWindows: [
      {
        windowId: Number,
        trainPeriod: String,
        testPeriod: String,
        accuracy: Number,
        f1Score: Number,
      },
    ],
    backtestResults: {
      strategyReturn: Number,
      buyHoldReturn: Number,
      sharpeRatio: Number,
      maxDrawdown: Number,
      numTrades: Number,
      winRate: Number,
      testPeriodStart: String,
      testPeriodEnd: String,
    },
    artifactPath: String,
    notes: String,
  },
  { timestamps: true },
);

module.exports = mongoose.model("ModelRun", modelRunSchema);
