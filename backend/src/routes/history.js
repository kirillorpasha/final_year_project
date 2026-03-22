const { Router } = require("express");
const { protect } = require("../middleware/auth");
const {
  getHistory,
  getHistoryById,
  deleteHistory,
} = require("../controllers/historyController");

const router = Router();

router.use(protect);

router.get("/", getHistory);
router.get("/:id", getHistoryById);
router.delete("/:id", deleteHistory);

module.exports = router;
