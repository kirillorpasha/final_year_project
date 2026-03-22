const { Router } = require("express");
const {
  getSummary,
  getLogicTests,
  getHistoricalOutcomes,
  getObjectivesMapping,
} = require("../controllers/evaluationController");

const router = Router();

// Evaluation endpoints are intentionally public to support academic access without login.
router.get("/summary", getSummary);
router.get("/logic-tests", getLogicTests);
router.get("/historical-outcomes", getHistoricalOutcomes);
router.get("/objectives-mapping", getObjectivesMapping);

module.exports = router;
