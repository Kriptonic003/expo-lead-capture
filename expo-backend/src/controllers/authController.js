const { v4: uuidv4 } = require("uuid");
const prisma = require("../utils/prisma");
const { generateOTP, sendOTPEmail } = require("../utils/otp");
const { signToken } = require("../utils/jwt");
const { generateQRCode, buildProfileUrl } = require("../utils/qrcode");
const logger = require("../utils/logger");

const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES || "10");

/**
 * POST /api/auth/send-otp
 * Send OTP to email (works for both signup and login)
 */
async function sendOTP(req, res) {
  const { email } = req.body;

  const otp = generateOTP();
  const otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Upsert user (create if new, update OTP if existing)
  const user = await prisma.user.upsert({
    where: { email },
    update: { otp, otpExpiry },
    create: {
      email,
      name: "",
      otp,
      otpExpiry,
      isVerified: false,
    },
  });

  await sendOTPEmail(email, otp, user.name || "there");

  logger.info(`OTP sent to ${email}`);

  return res.status(200).json({
    message: "OTP sent successfully. Check your email.",
    isNewUser: !user.name,
  });
}

/**
 * POST /api/auth/verify-otp
 * Verify OTP and issue JWT
 */
async function verifyOTP(req, res) {
  const { email, otp } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    return res.status(404).json({ error: "No account found for this email. Please request an OTP first." });
  }

  if (!user.otp || user.otp !== otp) {
    return res.status(400).json({ error: "Invalid OTP." });
  }

  if (!user.otpExpiry || new Date() > user.otpExpiry) {
    return res.status(400).json({ error: "OTP has expired. Please request a new one." });
  }

  // Mark verified and clear OTP
  const updatedUser = await prisma.user.update({
    where: { email },
    data: {
      isVerified: true,
      otp: null,
      otpExpiry: null,
    },
  });

  const token = signToken({ userId: updatedUser.id, email: updatedUser.email });

  return res.status(200).json({
    message: "Login successful.",
    token,
    user: {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      company: updatedUser.company,
      designation: updatedUser.designation,
      credits: updatedUser.credits,
      profileLink: updatedUser.profileLink,
      qrCodeUrl: updatedUser.qrCodeUrl,
      isProfileComplete: !!updatedUser.name && !!updatedUser.company,
    },
  });
}

/**
 * POST /api/auth/complete-profile
 * Complete user profile after first login; generates QR code
 */
async function completeProfile(req, res) {
  const { name, company, designation } = req.body;
  const userId = req.user.id;

  // Generate a unique profile link slug
  const profileLink = `${name.toLowerCase().replace(/\s+/g, "-")}-${uuidv4().slice(0, 8)}`;
  const profileUrl = buildProfileUrl(profileLink);

  // Generate QR code embedding the profile URL
  const qrCodeUrl = await generateQRCode(profileUrl);

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { name, company, designation, profileLink, qrCodeUrl },
  });

  return res.status(200).json({
    message: "Profile updated successfully.",
    user: {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      company: updatedUser.company,
      designation: updatedUser.designation,
      credits: updatedUser.credits,
      profileLink: updatedUser.profileLink,
      qrCodeUrl: updatedUser.qrCodeUrl,
    },
  });
}

/**
 * GET /api/auth/me
 * Return current user info
 */
async function getMe(req, res) {
  return res.status(200).json({ user: req.user });
}

module.exports = { sendOTP, verifyOTP, completeProfile, getMe };
