const mongoose = require("mongoose");

const evaluationSummarySchema = new mongoose.Schema(
  {
    functionalTests: [
      {
        id: String,
        description: String,
        expected: String,
        actual: String,
        result: { type: String, enum: ["pass", "partial", "fail"] },
        maCondition: String,
        rsiCondition: String,
      },
    ],
    logicTests: [
      {
        id: String,
        description: String,
        rationale: String,
        outcome: String,
        result: { type: String, enum: ["pass", "partial", "fail"] },
      },
    ],
    historicalOutcomes: [
      {
        date: String,
        symbol: String,
        recommendation: String,
        actualReturn5d: Number,
        directionMatch: Boolean,
        note: String,
      },
    ],
    explanationAssessment: [
      {
        criterion: String,
        met: Boolean,
        evidence: String,
      },
    ],
    objectivesMapping: [
      {
        objectiveId: String,
        description: String,
        implementedIn: String,
        status: { type: String, enum: ["met", "partial", "pending"] },
        evidence: String,
      },
    ],
    modelRunId: { type: mongoose.Schema.Types.ObjectId, ref: "ModelRun" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("EvaluationSummary", evaluationSummarySchema);
