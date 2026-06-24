const prisma = require("../utils/prisma");
const { generateQRCode, buildProfileUrl } = require("../utils/qrcode");
const logger = require("../utils/logger");

/**
 * GET /api/profile
 * Get full user profile
 */
async function getProfile(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      company: true,
      designation: true,
      credits: true,
      profileLink: true,
      qrCodeUrl: true,
      createdAt: true,
    },
  });

  return res.json({ user });
}

/**
 * PATCH /api/profile
 * Update profile fields; regenerate QR if name changes
 */
async function updateProfile(req, res) {
  const { name, company, designation } = req.body;
  const userId = req.user.id;

  const existing = await prisma.user.findUnique({ where: { id: userId } });
  let { profileLink, qrCodeUrl } = existing;

  // If name changed and no profileLink yet, generate one
  if (!profileLink && name) {
    const { v4: uuidv4 } = require("uuid");
    profileLink = `${name.toLowerCase().replace(/\s+/g, "-")}-${uuidv4().slice(0, 8)}`;
    qrCodeUrl = await generateQRCode(buildProfileUrl(profileLink));
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(name && { name }),
      ...(company !== undefined && { company }),
      ...(designation !== undefined && { designation }),
      ...(profileLink && { profileLink }),
      ...(qrCodeUrl && { qrCodeUrl }),
    },
    select: {
      id: true,
      email: true,
      name: true,
      company: true,
      designation: true,
      credits: true,
      profileLink: true,
      qrCodeUrl: true,
    },
  });

  return res.json({ message: "Profile updated.", user: updated });
}

/**
 * GET /api/profile/qr
 * Get or regenerate QR code for current user
 */
async function getQRCode(req, res) {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });

  if (!user.profileLink) {
    return res.status(400).json({ error: "Please complete your profile first." });
  }

  // Return existing or regenerate
  let qrCodeUrl = user.qrCodeUrl;
  if (!qrCodeUrl) {
    qrCodeUrl = await generateQRCode(buildProfileUrl(user.profileLink));
    await prisma.user.update({ where: { id: user.id }, data: { qrCodeUrl } });
  }

  return res.json({ qrCodeUrl, profileLink: user.profileLink });
}

/**
 * GET /api/profile/public/:profileLink
 * Public endpoint — returns visitor card info (no auth required)
 * This is the URL embedded in the QR code
 */
async function getPublicProfile(req, res) {
  const { profileLink } = req.params;

  const user = await prisma.user.findUnique({
    where: { profileLink },
    select: {
      id: true,
      name: true,
      company: true,
      designation: true,
      email: true,
      profileLink: true,
    },
  });

  if (!user) {
    return res.status(404).json({ error: "Profile not found." });
  }

  return res.json({ profile: user });
}

module.exports = { getProfile, updateProfile, getQRCode, getPublicProfile };
