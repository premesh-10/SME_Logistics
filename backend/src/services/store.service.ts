import prisma from '../config/db';

export const createStore = async (name: string, description: string, ownerId: number) => {
  return prisma.store.create({
    data: {
      name,
      description,
      ownerId,
    },
  });
};

export const getAllStores = async () => {
  return prisma.store.findMany({
    include: {
      owner: { select: { name: true, email: true } },
      defaultDeliveryPartner: { select: { id: true, name: true, email: true } },
    },
  });
};

export const getStoreById = async (id: number) => {
  return prisma.store.findUnique({
    where: { id },
    include: {
      products: true,
      owner: { select: { name: true, email: true } },
      defaultDeliveryPartner: { select: { id: true, name: true, email: true } },
    },
  });
};

export const getStoresByOwner = async (ownerId: number) => {
  return prisma.store.findMany({
    where: { ownerId },
    include: {
      defaultDeliveryPartner: { select: { id: true, name: true, email: true } },
    },
  });
};

export const updateStore = async (id: number, ownerId: number, data: { name?: string; description?: string; defaultDeliveryPartnerId?: number | null }) => {
  const store = await prisma.store.findUnique({ where: { id } });
  if (!store) throw new Error('Store not found');
  if (store.ownerId !== ownerId) throw new Error('Unauthorized');

  return prisma.store.update({
    where: { id },
    data,
    include: { defaultDeliveryPartner: { select: { id: true, name: true, email: true } } },
  });
};

export const deleteStore = async (id: number, ownerId: number) => {
  const store = await prisma.store.findUnique({ where: { id } });
  if (!store) throw new Error('Store not found');
  if (store.ownerId !== ownerId) throw new Error('Unauthorized');

  return prisma.store.delete({
    where: { id },
  });
};
