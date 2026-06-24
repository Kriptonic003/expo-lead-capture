const express = require("express");
const { body, param } = require("express-validator");

const {
  scanLead,
  getLeads,
  getLead,
  updateNotes,
  deleteLead,
  exportLeadsCSV,
} = require("../controllers/leadsController");
const { authenticate } = require("../middleware/auth");
const { validate } = require("../middleware/validate");

const router = express.Router();

// All leads routes require authentication
router.use(authenticate);

/**
 * POST /api/leads/scan
 * Scan a visitor QR (profileLink) and capture lead
 */
router.post(
  "/scan",
  [body("profileLink").trim().notEmpty().withMessage("profileLink is required")],
  validate,
  scanLead
);

/**
 * GET /api/leads/export/csv
 * Download all leads as CSV
 * Must be BEFORE /:id route to avoid conflict
 */
router.get("/export/csv", exportLeadsCSV);

/**
 * GET /api/leads
 * List all leads with optional search & pagination
 */
router.get("/", getLeads);

/**
 * GET /api/leads/:id
 * Get a single lead by ID
 */
router.get(
  "/:id",
  [param("id").isUUID().withMessage("Invalid lead ID")],
  validate,
  getLead
);

/**
 * PATCH /api/leads/:id/notes
 * Update notes for a lead
 */
router.patch(
  "/:id/notes",
  [
    param("id").isUUID().withMessage("Invalid lead ID"),
    body("notes").isString().withMessage("Notes must be a string"),
  ],
  validate,
  updateNotes
);

/**
 * DELETE /api/leads/:id
 * Delete a lead
 */
router.delete(
  "/:id",
  [param("id").isUUID().withMessage("Invalid lead ID")],
  validate,
  deleteLead
);

module.exports = router;
