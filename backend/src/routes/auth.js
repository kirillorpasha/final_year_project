const { Router } = require("express");
const { protect } = require("../middleware/auth");
const { handleValidationErrors } = require("../middleware/validate");
const {
  register,
  login,
  getMe,
  registerRules,
  loginRules,
} = require("../controllers/authController");

const router = Router();

router.post("/register", registerRules, handleValidationErrors, register);
router.post("/login", loginRules, handleValidationErrors, login);
router.get("/me", protect, getMe);

module.exports = router;
