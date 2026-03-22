const { Router } = require("express");
const { protect } = require("../middleware/auth");
const { handleValidationErrors } = require("../middleware/validate");
const {
  requestAnalysis,
  getResult,
  requestRules,
} = require("../controllers/analysisController");

const router = Router();

router.use(protect); // All analysis routes require authentication

router.post("/request", requestRules, handleValidationErrors, requestAnalysis);
router.get("/result/:id", getResult);

module.exports = router;
