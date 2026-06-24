const { v4: uuidv4 } = require("uuid");
const prisma = require("../utils/prisma");
const {
  createRazorpayOrder,
  verifyPaymentSignature,
  getCreditPackage,
  CREDIT_PACKAGES,
} = require("../utils/razorpay");
const logger = require("../utils/logger");

/**
 * GET /api/payments/packages
 * Return available credit packages
 */
async function getCreditPackages(req, res) {
  return res.json({ packages: CREDIT_PACKAGES });
}

/**
 * POST /api/payments/create-order
 * Create a Razorpay order for a credit package
 */
async function createOrder(req, res) {
  const { packageId } = req.body;

  const pack = getCreditPackage(packageId);
  if (!pack) {
    return res.status(400).json({ error: "Invalid credit package." });
  }

  const receipt = `rcpt_${uuidv4().slice(0, 16)}`;

  // Create Razorpay order
  const razorpayOrder = await createRazorpayOrder({
    amount: pack.amountPaise,
    currency: "INR",
    receipt,
    notes: {
      userId: req.user.id,
      packageId,
      credits: pack.credits,
    },
  });

  // Create a pending transaction record
  const transaction = await prisma.transaction.create({
    data: {
      userId: req.user.id,
      credits: pack.credits,
      amount: pack.amountPaise / 100,
      currency: "INR",
      razorpayOrderId: razorpayOrder.id,
      status: "PENDING",
    },
  });

  // Create payment record
  await prisma.payment.create({
    data: {
      userId: req.user.id,
      transactionId: transaction.id,
      razorpayOrderId: razorpayOrder.id,
      amount: pack.amountPaise / 100,
      currency: "INR",
      receipt,
      status: "CREATED",
    },
  });

  logger.info(`Order created: ${razorpayOrder.id} for user ${req.user.id}`);

  return res.status(201).json({
    orderId: razorpayOrder.id,
    amount: pack.amountPaise,
    currency: "INR",
    keyId: process.env.RAZORPAY_KEY_ID,
    pack,
    receipt,
    prefill: {
      name: req.user.name,
      email: req.user.email,
    },
  });
}

/**
 * POST /api/payments/verify
 * Verify Razorpay payment signature after frontend confirms payment
 * Credits are added here as a fallback; webhook is the primary credit updater
 */
async function verifyPayment(req, res) {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  const isValid = verifyPaymentSignature({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
  });

  if (!isValid) {
    logger.warn(`Invalid payment signature for order ${razorpayOrderId}`);
    return res.status(400).json({ error: "Payment verification failed. Signature mismatch." });
  }

  // Find transaction
  const transaction = await prisma.transaction.findUnique({
    where: { razorpayOrderId },
  });

  if (!transaction) {
    return res.status(404).json({ error: "Transaction not found." });
  }

  // Idempotency check - don't credit twice
  if (transaction.status === "SUCCESS") {
    const user = await prisma.user.findUnique({
      where: { id: transaction.userId },
      select: { credits: true },
    });
    return res.json({
      message: "Payment already verified.",
      credits: user.credits,
    });
  }

  // Update transaction & add credits atomically
  const [updatedTx, updatedUser] = await prisma.$transaction([
    prisma.transaction.update({
      where: { razorpayOrderId },
      data: {
        razorpayPaymentId,
        razorpaySignature,
        status: "SUCCESS",
      },
    }),
    prisma.user.update({
      where: { id: transaction.userId },
      data: { credits: { increment: transaction.credits } },
    }),
    prisma.payment.update({
      where: { razorpayOrderId },
      data: { status: "CAPTURED", razorpayPaymentId },
    }),
  ]);

  logger.info(
    `Payment verified: order=${razorpayOrderId}, payment=${razorpayPaymentId}, credits+${transaction.credits} for user=${transaction.userId}`
  );

  return res.json({
    message: `Payment successful! ${transaction.credits} credits added.`,
    credits: updatedUser.credits,
    creditsAdded: transaction.credits,
  });
}

/**
 * GET /api/payments/history
 * Get transaction history for current user
 */
async function getPaymentHistory(req, res) {
  const transactions = await prisma.transaction.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return res.json({ transactions });
}

module.exports = { getCreditPackages, createOrder, verifyPayment, getPaymentHistory };
