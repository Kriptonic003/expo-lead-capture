const nodemailer = require("nodemailer");
const logger = require("./logger");

/**
 * Generate a 6-digit numeric OTP
 */
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Create a reusable mail transporter
 */
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || "587"),
    secure: process.env.EMAIL_PORT === "465",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

/**
 * Send OTP email for login/signup
 */
async function sendOTPEmail(to, otp, name = "there") {
  const transporter = createTransporter();

  const mailOptions = {
    from: process.env.EMAIL_FROM || "no-reply@expoleads.com",
    to,
    subject: "Your Expo Lead Capture OTP",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #1a56db;">Expo Lead Capture</h2>
        <p>Hi ${name},</p>
        <p>Your one-time password (OTP) for login is:</p>
        <div style="background:#f3f4f6; border-radius:8px; padding:20px; text-align:center; margin: 20px 0;">
          <span style="font-size:36px; font-weight:bold; letter-spacing:8px; color:#1a56db;">${otp}</span>
        </div>
        <p style="color:#6b7280; font-size:13px;">This OTP is valid for ${process.env.OTP_EXPIRY_MINUTES || 10} minutes. Do not share it with anyone.</p>
        <hr style="border:none; border-top:1px solid #e5e7eb; margin:24px 0;" />
        <p style="color:#9ca3af; font-size:12px;">Expo Lead Capture &mdash; Powered by Tomatrix</p>
      </div>
    `,
    text: `Your Expo Lead Capture OTP is: ${otp}. Valid for ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.`,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    logger.info(`OTP email sent to ${to} | MessageId: ${info.messageId}`);
    // For Ethereal, log preview URL
    if (nodemailer.getTestMessageUrl(info)) {
      logger.info(`📧 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }
    return { success: true, messageId: info.messageId };
  } catch (err) {
    logger.error(`Failed to send OTP email to ${to}: ${err.message}`);
    throw new Error("Failed to send OTP email");
  }
}

module.exports = { generateOTP, sendOTPEmail };
