const QRCode = require("qrcode");
const logger = require("./logger");

/**
 * Generate a QR code as a base64 data URL
 * @param {string} data - The data to encode (e.g., profile URL or user ID)
 * @returns {Promise<string>} Base64 data URL of the QR code image
 */
async function generateQRCode(data) {
  try {
    const qrDataUrl = await QRCode.toDataURL(data, {
      errorCorrectionLevel: "H",
      type: "image/png",
      quality: 0.92,
      margin: 1,
      color: {
        dark: "#1a56db",  // Blue QR dots
        light: "#ffffff", // White background
      },
      width: 300,
    });
    logger.debug(`QR code generated for: ${data}`);
    return qrDataUrl;
  } catch (err) {
    logger.error(`QR code generation failed: ${err.message}`);
    throw new Error("Failed to generate QR code");
  }
}

/**
 * Build a visitor profile URL to embed in QR code
 * @param {string} profileLink - Unique profile slug/identifier
 * @returns {string}
 */
function buildProfileUrl(profileLink) {
  const base = process.env.FRONTEND_URL || "http://localhost:3000";
  return `${base}/profile/${profileLink}`;
}

module.exports = { generateQRCode, buildProfileUrl };
