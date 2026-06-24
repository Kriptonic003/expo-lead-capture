const express = require("express");
const { body } = require("express-validator");
const rateLimit = require("express-rate-limit");

const { sendOTP, verifyOTP, completeProfile, getMe } = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");
const { validate } = require("../middleware/validate");

const router = express.Router();

// Stricter rate limit for OTP endpoints
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5,
  message: { error: "Too many OTP requests. Please wait 10 minutes and try again." },
});

/**
 * POST /api/auth/send-otp
 * Request OTP to email
 */
router.post(
  "/send-otp",
  otpLimiter,
  [body("email").isEmail().normalizeEmail().withMessage("Valid email is required")],
  validate,
  sendOTP
);

/**
 * POST /api/auth/verify-otp
 * Verify OTP and receive JWT
 */
router.post(
  "/verify-otp",
  otpLimiter,
  [
    body("email").isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("otp")
      .isLength({ min: 6, max: 6 })
      .isNumeric()
      .withMessage("OTP must be a 6-digit number"),
  ],
  validate,
  verifyOTP
);

/**
 * POST /api/auth/complete-profile
 * Complete profile after first login (protected)
 */
router.post(
  "/complete-profile",
  authenticate,
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("company").trim().notEmpty().withMessage("Company is required"),
    body("designation").trim().optional(),
  ],
  validate,
  completeProfile
);

/**
 * GET /api/auth/me
 * Get current user (protected)
 */
router.get("/me", authenticate, getMe);

module.exports = router;
