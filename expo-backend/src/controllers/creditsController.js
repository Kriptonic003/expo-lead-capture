const prisma = require("../utils/prisma");

/**
 * GET /api/credits/balance
 * Get current credit balance
 */
async function getBalance(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { credits: true },
  });

  return res.json({ credits: user.credits });
}

/**
 * GET /api/credits/history
 * Get credit transaction history (purchases + usage)
 */
async function getCreditHistory(req, res) {
  const { page = 1, limit = 20 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      skip,
      take: parseInt(limit),
      select: {
        id: true,
        credits: true,
        amount: true,
        currency: true,
        status: true,
        razorpayOrderId: true,
        razorpayPaymentId: true,
        createdAt: true,
      },
    }),
    prisma.transaction.count({ where: { userId: req.user.id } }),
  ]);

  return res.json({
    transactions,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
    },
  });
}

module.exports = { getBalance, getCreditHistory };
