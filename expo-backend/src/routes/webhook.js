const express = require("express");
const { handleRazorpayWebhook } = require("../controllers/webhookController");

const router = express.Router();

/**
 * POST /api/webhook/razorpay
 * Razorpay webhook endpoint
 * NOTE: Raw body parsing is applied in index.js BEFORE this route
 * so signature verification works correctly.
 */
router.post("/razorpay", handleRazorpayWebhook);

module.exports = router;
