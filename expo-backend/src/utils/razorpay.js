const Razorpay = require("razorpay");
const crypto = require("crypto");
const logger = require("./logger");

// Credit packages available for purchase
const CREDIT_PACKAGES = [
  { id: "small", label: "Starter Pack", credits: 10, amountPaise: 49900 },
  { id: "medium", label: "Growth Pack", credits: 25, amountPaise: 99900 },
  { id: "large", label: "Pro Pack", credits: 60, amountPaise: 199900 },
];

/**
 * Get Razorpay client instance (lazy init so missing keys don't crash startup)
 */
function getRazorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error(
      "Razorpay credentials not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env"
    );
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

/**
 * Create a Razorpay order
 */
async function createRazorpayOrder({ amount, currency = "INR", receipt, notes = {} }) {
  const razorpay = getRazorpayClient();
  const order = await razorpay.orders.create({
    amount, // in paise
    currency,
    receipt,
    notes,
  });
  logger.info(`Razorpay order created: ${order.id}`);
  return order;
}

/**
 * Verify Razorpay payment signature
 * Called after frontend payment completion
 */
function verifyPaymentSignature({ orderId, paymentId, signature }) {
  const body = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest("hex");

  return expectedSignature === signature;
}

/**
 * Verify Razorpay webhook signature
 * Called in the webhook handler
 */
function verifyWebhookSignature(rawBody, receivedSignature) {
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  return expectedSignature === receivedSignature;
}

/**
 * Get credit package by ID
 */
function getCreditPackage(packageId) {
  return CREDIT_PACKAGES.find((p) => p.id === packageId) || null;
}

module.exports = {
  CREDIT_PACKAGES,
  createRazorpayOrder,
  verifyPaymentSignature,
  verifyWebhookSignature,
  getCreditPackage,
};
