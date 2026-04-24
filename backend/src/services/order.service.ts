import prisma from '../config/db';
import { OrderStatus } from '@prisma/client';

export const createOrder = async (customerId: number, storeId: number, items: { productId: number; quantity: number }[]) => {
  // Validate store and items
  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { id: true, ownerId: true, defaultDeliveryPartnerId: true } });
  if (!store) throw new Error('Store not found');

  const products = await prisma.product.findMany({
    where: { id: { in: items.map(i => i.productId) }, storeId }
  });

  if (products.length !== items.length) {
    throw new Error('Some products are invalid or do not belong to this store');
  }

  // Calculate total and prepare order items
  let total = 0;
  const orderItemsData = items.map(item => {
    const product = products.find(p => p.id === item.productId)!;
    total += product.price * item.quantity;
    return {
      productId: product.id,
      quantity: item.quantity,
      price: product.price,
    };
  });

  // Mock coordinates clustered around a center point (e.g., London) for demo algorithms
  const baseLat = 51.505;
  const baseLng = -0.09;
  const mockLat = baseLat + (Math.random() - 0.5) * 0.05; // ~5km radius
  const mockLng = baseLng + (Math.random() - 0.5) * 0.05;

  // Mock requirements mask: randomly assign REQUIRES_CAR (4) or 0
  const mockRequirementsMask = Math.random() > 0.5 ? 4 : 0;

  // Create order transaction
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        customerId,
        storeId,
        total,
        deliveryLat: mockLat,
        deliveryLng: mockLng,
        requirementsMask: mockRequirementsMask,
        items: {
          create: orderItemsData
        }
      },
      include: {
        items: { include: { product: true } }
      }
    });

    // Generate Financial Ledger Entry
    const deliveryFee = 5.0; // Flat delivery fee
    const platformCommission = parseFloat((total * 0.10).toFixed(2)); // 10% platform fee
    const businessEarning = parseFloat((total - platformCommission).toFixed(2));

    // The customer conceptually pays (Total + Delivery Fee)
    const totalAmountPaid = total + deliveryFee;

    await tx.transaction.create({
      data: {
        orderId: order.id,
        totalAmount: totalAmountPaid,
        platformCommission,
        businessEarning,
        deliveryFee,
        status: 'PENDING'
      }
    });

    // Auto-assign to the store's preferred delivery partner if set
    if (store.defaultDeliveryPartnerId) {
      await tx.delivery.create({
        data: {
          orderId: order.id,
          partnerId: store.defaultDeliveryPartnerId,
        }
      });
      // Immediately accept the order since a partner is pre-assigned
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'ACCEPTED' }
      });
    }

    return order;
  });
};

export const getCustomerOrders = async (customerId: number) => {
  return prisma.order.findMany({
    where: { customerId },
    include: {
      store: { select: { id: true, name: true } },
      items: { include: { product: { select: { id: true, name: true } } } }
    },
    orderBy: { createdAt: 'desc' }
  });
};

export const getStoreOrders = async (storeId: number, ownerId: number) => {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) throw new Error('Store not found');
  if (store.ownerId !== ownerId) throw new Error('Unauthorized access to store orders');

  return prisma.order.findMany({
    where: { storeId },
    include: {
      customer: { select: { id: true, name: true, email: true } },
      items: { include: { product: { select: { id: true, name: true } } } }
    },
    orderBy: { createdAt: 'desc' }
  });
};

export const updateOrderStatus = async (orderId: number, status: OrderStatus, ownerId: number) => {
  const order = await prisma.order.findUnique({ 
    where: { id: orderId }, 
    include: { store: true } 
  });
  
  if (!order) throw new Error('Order not found');
  if (order.store.ownerId !== ownerId) throw new Error('Unauthorized to update this order');

  // Basic status flow validation could be added here
  
  return prisma.order.update({
    where: { id: orderId },
    data: { status }
  });
};
