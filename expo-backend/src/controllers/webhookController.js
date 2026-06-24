const prisma = require("../utils/prisma");
const { verifyWebhookSignature } = require("../utils/razorpay");
const logger = require("../utils/logger");

/**
 * POST /api/webhook/razorpay
 * Handle Razorpay payment webhooks
 * Raw body is required for signature verification — ensure this route
 * is mounted BEFORE express.json() in index.js
 */
async function handleRazorpayWebhook(req, res) {
  const signature = req.headers["x-razorpay-signature"];

  if (!signature) {
    logger.warn("Webhook received without signature header");
    return res.status(400).json({ error: "Missing webhook signature." });
  }

  // req.body is a Buffer (raw) at this point
  const rawBody = req.body;

  const isValid = verifyWebhookSignature(rawBody, signature);
  if (!isValid) {
    logger.warn("Webhook signature verification failed");
    return res.status(400).json({ error: "Invalid webhook signature." });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString());
  } catch {
    return res.status(400).json({ error: "Invalid JSON payload." });
  }

  const event = payload.event;
  logger.info(`Razorpay webhook received: ${event}`);

  switch (event) {
    case "payment.captured":
      await handlePaymentCaptured(payload);
      break;

    case "payment.failed":
      await handlePaymentFailed(payload);
      break;

    case "order.paid":
      await handleOrderPaid(payload);
      break;

    default:
      logger.info(`Unhandled webhook event: ${event}`);
  }

  // Always respond 200 to Razorpay quickly
  return res.status(200).json({ received: true });
}

/**
 * Handle payment.captured event
 * Primary credit-granting path via webhook
 */
async function handlePaymentCaptured(payload) {
  const payment = payload.payload?.payment?.entity;
  if (!payment) return;

  const { order_id: orderId, id: paymentId, amount } = payment;

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { razorpayOrderId: orderId },
    });

    if (!transaction) {
      logger.warn(`Webhook: No transaction found for order ${orderId}`);
      return;
    }

    if (transaction.status === "SUCCESS") {
      logger.info(`Webhook: Transaction ${transaction.id} already SUCCESS, skipping.`);
      return;
    }

    // Credit user atomically
    await prisma.$transaction([
      prisma.transaction.update({
        where: { razorpayOrderId: orderId },
        data: {
          razorpayPaymentId: paymentId,
          status: "SUCCESS",
        },
      }),
      prisma.user.update({
        where: { id: transaction.userId },
        data: { credits: { increment: transaction.credits } },
      }),
      prisma.payment.update({
        where: { razorpayOrderId: orderId },
        data: {
          status: "CAPTURED",
          webhookVerified: true,
          razorpayPaymentId: paymentId,
        },
      }),
    ]);

    logger.info(
      `Webhook SUCCESS: +${transaction.credits} credits for user=${transaction.userId}, order=${orderId}`
    );
  } catch (err) {
    logger.error(`Webhook handlePaymentCaptured error: ${err.message}`);
  }
}

/**
 * Handle payment.failed event
 */
async function handlePaymentFailed(payload) {
  const payment = payload.payload?.payment?.entity;
  if (!payment) return;

  const { order_id: orderId, id: paymentId } = payment;

  try {
    await prisma.transaction.updateMany({
      where: { razorpayOrderId: orderId, status: "PENDING" },
      data: { razorpayPaymentId: paymentId, status: "FAILED" },
    });

    await prisma.payment.updateMany({
      where: { razorpayOrderId: orderId },
      data: { status: "FAILED", webhookVerified: true },
    });

    logger.info(`Webhook FAILED: order=${orderId}`);
  } catch (err) {
    logger.error(`Webhook handlePaymentFailed error: ${err.message}`);
  }
}

/**
 * Handle order.paid event (backup for payment.captured)
 */
async function handleOrderPaid(payload) {
  const order = payload.payload?.order?.entity;
  const payment = payload.payload?.payment?.entity;
  if (!order || !payment) return;

  // Delegate to captured handler with same structure
  await handlePaymentCaptured({
    payload: { payment: { entity: { ...payment, order_id: order.id } } },
  });
}

module.exports = { handleRazorpayWebhook };
