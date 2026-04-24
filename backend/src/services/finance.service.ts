import prisma from '../config/db';

export const getBusinessEarnings = async (ownerId: number) => {
  // Find all stores owned by this user
  const stores = await prisma.store.findMany({
    where: { ownerId },
    select: { id: true }
  });
  
  const storeIds = stores.map(s => s.id);

  // Find all transactions linked to orders from these stores
  const transactions = await prisma.transaction.findMany({
    where: {
      order: { storeId: { in: storeIds } }
    },
    include: { order: true }
  });

  const summary = {
    totalEarnings: 0,
    pendingEarnings: 0,
    settledEarnings: 0,
    transactions
  };

  transactions.forEach(tx => {
    summary.totalEarnings += tx.businessEarning;
    if (tx.status === 'PENDING') summary.pendingEarnings += tx.businessEarning;
    if (tx.status === 'SETTLED') summary.settledEarnings += tx.businessEarning;
  });

  return summary;
};

export const getDeliveryEarnings = async (partnerId: number) => {
  // Find all completed deliveries by this partner
  const deliveries = await prisma.delivery.findMany({
    where: { partnerId, order: { status: 'DELIVERED' } }, // Only count if actually delivered
    include: { order: { include: { transaction: true } } }
  });

  const summary = {
    totalEarnings: 0,
    pendingEarnings: 0,
    settledEarnings: 0,
    completedDeliveries: deliveries.length,
    deliveries: deliveries.map(d => ({
      deliveryId: d.id,
      orderId: d.orderId,
      fee: d.order.transaction?.deliveryFee || 0,
      status: d.order.transaction?.status
    }))
  };

  deliveries.forEach(d => {
    const tx = d.order.transaction;
    if (tx) {
      summary.totalEarnings += tx.deliveryFee;
      if (tx.status === 'PENDING') summary.pendingEarnings += tx.deliveryFee;
      if (tx.status === 'SETTLED') summary.settledEarnings += tx.deliveryFee;
    }
  });

  return summary;
};

export const getAdminFinancials = async () => {
  const transactions = await prisma.transaction.findMany({
    include: { order: true }
  });

  const summary = {
    totalGMV: 0, // Gross Merchandise Value (Total paid by customers)
    totalPlatformCommission: 0,
    totalBusinessPayouts: 0,
    totalDeliveryPayouts: 0,
    pendingSettlements: 0,
    settledAmount: 0,
    recentTransactions: transactions.slice(-50).reverse() // Last 50
  };

  transactions.forEach(tx => {
    summary.totalGMV += tx.totalAmount;
    summary.totalPlatformCommission += tx.platformCommission;
    summary.totalBusinessPayouts += tx.businessEarning;
    summary.totalDeliveryPayouts += tx.deliveryFee;
    
    // Amount platform currently owes out (Business + Delivery)
    const payoutAmount = tx.businessEarning + tx.deliveryFee;
    if (tx.status === 'PENDING') summary.pendingSettlements += payoutAmount;
    if (tx.status === 'SETTLED') summary.settledAmount += payoutAmount;
  });

  return summary;
};

export const settleAllPending = async () => {
  const updated = await prisma.transaction.updateMany({
    where: { status: 'PENDING' },
    data: { status: 'SETTLED' }
  });
  return { message: `Settled ${updated.count} transactions.` };
};
