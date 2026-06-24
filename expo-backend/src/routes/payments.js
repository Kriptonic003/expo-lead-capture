const express = require("express");
const { body } = require("express-validator");

const {
  getCreditPackages,
  createOrder,
  verifyPayment,
  getPaymentHistory,
} = require("../controllers/paymentsController");
const { authenticate } = require("../middleware/auth");
const { validate } = require("../middleware/validate");

const router = express.Router();

// All payment routes require authentication
router.use(authenticate);

/**
 * GET /api/payments/packages
 * List available credit packages
 */
router.get("/packages", getCreditPackages);

/**
 * GET /api/payments/history
 * Get payment history for current user
 */
router.get("/history", getPaymentHistory);

/**
 * POST /api/payments/create-order
 * Create a Razorpay order for a credit package
 */
router.post(
  "/create-order",
  [
    body("packageId")
      .isIn(["small", "medium", "large"])
      .withMessage("Invalid package. Choose small, medium, or large."),
  ],
  validate,
  createOrder
);

/**
 * POST /api/payments/verify
 * Verify Razorpay payment after frontend checkout
 */
router.post(
  "/verify",
  [
    body("razorpayOrderId").notEmpty().withMessage("razorpayOrderId is required"),
    body("razorpayPaymentId").notEmpty().withMessage("razorpayPaymentId is required"),
    body("razorpaySignature").notEmpty().withMessage("razorpaySignature is required"),
  ],
  validate,
  verifyPayment
);

module.exports = router;
