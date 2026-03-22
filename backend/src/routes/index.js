const { Router } = require("express");

const router = Router();

router.use("/health", require("./health"));
router.use("/auth", require("./auth"));
router.use("/analysis", require("./analysis"));
router.use("/history", require("./history"));
router.use("/evaluation", require("./evaluation"));
router.use("/prices", require("./prices"));

module.exports = router;
