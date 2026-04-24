import prisma from '../config/db';
import { Role, OrderStatus } from '@prisma/client';

export const assignDelivery = async (orderId: number, partnerId: number, ownerId: number) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { store: true, delivery: true }
  });

  if (!order) throw new Error('Order not found');
  if (order.store.ownerId !== ownerId) throw new Error('Unauthorized to assign delivery for this order');
  if (order.delivery) throw new Error('Order is already assigned to a delivery partner');
  
  const partner = await prisma.user.findUnique({ where: { id: partnerId } });
  if (!partner) throw new Error('Partner not found');
  if (partner.role !== Role.DELIVERY_PARTNER) throw new Error('User is not a delivery partner');

  return prisma.delivery.create({
    data: {
      orderId,
      partnerId
    }
  });
};

export const getPartnerDeliveries = async (partnerId: number) => {
  return prisma.delivery.findMany({
    where: { partnerId },
    include: {
      order: {
        include: {
          store: { select: { name: true, id: true } },
          customer: { select: { name: true, email: true } },
          items: { include: { product: { select: { name: true } } } }
        }
      }
    },
    orderBy: { assignedAt: 'desc' }
  });
};

export const updateDeliveryStatus = async (deliveryId: number, partnerId: number, status: OrderStatus) => {
  const delivery = await prisma.delivery.findUnique({
    where: { id: deliveryId },
    include: { order: true }
  });

  if (!delivery) throw new Error('Delivery not found');
  if (delivery.partnerId !== partnerId) throw new Error('Unauthorized');

  // Update both the order status and potentially the delivery completedAt
  const updateData: any = { status };
  const deliveryUpdateData: any = {};

  if (status === 'DELIVERED') {
    deliveryUpdateData.completedAt = new Date();
  }

  const [, updatedOrder] = await prisma.$transaction([
    prisma.delivery.update({ where: { id: deliveryId }, data: deliveryUpdateData }),
    prisma.order.update({ where: { id: delivery.orderId }, data: updateData })
  ]);

  return updatedOrder;
};
