const express = require("express");
const { body } = require("express-validator");

const {
  getProfile,
  updateProfile,
  getQRCode,
  getPublicProfile,
} = require("../controllers/profileController");
const { authenticate } = require("../middleware/auth");
const { validate } = require("../middleware/validate");

const router = express.Router();

/**
 * GET /api/profile
 * Get current user's full profile (protected)
 */
router.get("/", authenticate, getProfile);

/**
 * PATCH /api/profile
 * Update profile (protected)
 */
router.patch(
  "/",
  authenticate,
  [
    body("name").trim().optional().notEmpty().withMessage("Name cannot be empty"),
    body("company").trim().optional(),
    body("designation").trim().optional(),
  ],
  validate,
  updateProfile
);

/**
 * GET /api/profile/qr
 * Get QR code data URL (protected)
 */
router.get("/qr", authenticate, getQRCode);

/**
 * GET /api/profile/public/:profileLink
 * Public profile (used by QR scan / visitor card)
 */
router.get("/public/:profileLink", getPublicProfile);

module.exports = router;
