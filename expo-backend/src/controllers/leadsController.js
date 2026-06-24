const prisma = require("../utils/prisma");
const { leadsToCSV } = require("../utils/csv");
const logger = require("../utils/logger");

/**
 * POST /api/leads/scan
 * Scan a visitor QR code (profileLink) and capture as a lead
 * Deducts 1 credit from collector
 */
async function scanLead(req, res) {
  const { profileLink } = req.body;
  const collectorId = req.user.id;

  // Credit check
  if (req.user.credits <= 0) {
    return res.status(403).json({
      error: "Insufficient credits. Please purchase credits to scan leads.",
      credits: req.user.credits,
    });
  }

  // Find visitor by profileLink
  const visitor = await prisma.user.findUnique({
    where: { profileLink },
    select: { id: true, name: true, email: true, company: true, designation: true },
  });

  if (!visitor) {
    return res.status(404).json({ error: "Visitor profile not found. QR code may be invalid." });
  }

  if (visitor.id === collectorId) {
    return res.status(400).json({ error: "You cannot scan your own QR code." });
  }

  // Check for duplicate (same collector + visitor)
  const existing = await prisma.lead.findFirst({
    where: { collectorId, visitorEmail: visitor.email },
  });

  if (existing) {
    return res.status(409).json({
      error: "You have already scanned this visitor.",
      lead: existing,
    });
  }

  // Atomic: create lead + deduct credit
  const [lead] = await prisma.$transaction([
    prisma.lead.create({
      data: {
        collectorId,
        visitorEmail: visitor.email,
        visitorName: visitor.name,
        visitorCompany: visitor.company,
        visitorDesignation: visitor.designation,
      },
    }),
    prisma.user.update({
      where: { id: collectorId },
      data: { credits: { decrement: 1 } },
    }),
  ]);

  // Fetch updated credits
  const updatedUser = await prisma.user.findUnique({
    where: { id: collectorId },
    select: { credits: true },
  });

  logger.info(`Lead scanned: collector=${collectorId}, visitor=${visitor.email}`);

  return res.status(201).json({
    message: "Lead captured successfully!",
    lead,
    remainingCredits: updatedUser.credits,
  });
}

/**
 * GET /api/leads
 * List all leads collected by current user
 */
async function getLeads(req, res) {
  const { page = 1, limit = 20, search } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where = {
    collectorId: req.user.id,
    ...(search && {
      OR: [
        { visitorName: { contains: search } },
        { visitorEmail: { contains: search } },
        { visitorCompany: { contains: search } },
        { notes: { contains: search } },
      ],
    }),
  };

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      orderBy: { scannedAt: "desc" },
      skip,
      take: parseInt(limit),
    }),
    prisma.lead.count({ where }),
  ]);

  return res.json({
    leads,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
    },
  });
}

/**
 * GET /api/leads/:id
 * Get single lead detail
 */
async function getLead(req, res) {
  const lead = await prisma.lead.findFirst({
    where: { id: req.params.id, collectorId: req.user.id },
  });

  if (!lead) {
    return res.status(404).json({ error: "Lead not found." });
  }

  return res.json({ lead });
}

/**
 * PATCH /api/leads/:id/notes
 * Add or update notes for a lead
 */
async function updateNotes(req, res) {
  const { notes } = req.body;

  const lead = await prisma.lead.findFirst({
    where: { id: req.params.id, collectorId: req.user.id },
  });

  if (!lead) {
    return res.status(404).json({ error: "Lead not found." });
  }

  const updated = await prisma.lead.update({
    where: { id: req.params.id },
    data: { notes },
  });

  return res.json({ message: "Notes updated.", lead: updated });
}

/**
 * DELETE /api/leads/:id
 * Delete a lead (does NOT refund credits)
 */
async function deleteLead(req, res) {
  const lead = await prisma.lead.findFirst({
    where: { id: req.params.id, collectorId: req.user.id },
  });

  if (!lead) {
    return res.status(404).json({ error: "Lead not found." });
  }

  await prisma.lead.delete({ where: { id: req.params.id } });

  return res.json({ message: "Lead deleted." });
}

/**
 * GET /api/leads/export/csv
 * Export all leads as CSV
 */
async function exportLeadsCSV(req, res) {
  const leads = await prisma.lead.findMany({
    where: { collectorId: req.user.id },
    orderBy: { scannedAt: "desc" },
  });

  if (leads.length === 0) {
    return res.status(400).json({ error: "No leads to export." });
  }

  const csv = leadsToCSV(leads);
  const filename = `leads-${req.user.name?.replace(/\s/g, "-") || "export"}-${Date.now()}.csv`;

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  return res.send(csv);
}

module.exports = { scanLead, getLeads, getLead, updateNotes, deleteLead, exportLeadsCSV };
