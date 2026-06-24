const { verifyToken, extractToken } = require("../utils/jwt");
const prisma = require("../utils/prisma");
const logger = require("../utils/logger");

/**
 * Protect routes - requires valid JWT
 */
async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({ error: "Authentication required. Please log in." });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({ error: "Invalid or expired token. Please log in again." });
    }

    // Fetch fresh user from DB
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        company: true,
        designation: true,
        credits: true,
        isVerified: true,
        profileLink: true,
        qrCodeUrl: true,
      },
    });

    if (!user) {
      return res.status(401).json({ error: "User account not found." });
    }

    if (!user.isVerified) {
      return res.status(403).json({ error: "Email not verified. Please complete OTP verification." });
    }

    req.user = user;
    next();
  } catch (err) {
    logger.error(`Auth middleware error: ${err.message}`);
    return res.status(500).json({ error: "Authentication error." });
  }
}

module.exports = { authenticate };
