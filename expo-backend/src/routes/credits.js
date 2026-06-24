const express = require("express");

const { getBalance, getCreditHistory } = require("../controllers/creditsController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

/**
 * GET /api/credits/balance
 * Get credit balance
 */
router.get("/balance", getBalance);

/**
 * GET /api/credits/history
 * Get credit transaction history
 */
router.get("/history", getCreditHistory);

module.exports = router;
