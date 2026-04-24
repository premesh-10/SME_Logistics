import prisma from '../config/db';

export const createProduct = async (storeId: number, name: string, description: string, price: number, ownerId: number) => {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) throw new Error('Store not found');
  if (store.ownerId !== ownerId) throw new Error('Unauthorized');

  return prisma.product.create({
    data: {
      name,
      description,
      price,
      storeId,
    },
  });
};

export const updateProduct = async (productId: number, data: { name?: string; description?: string; price?: number }, ownerId: number) => {
  const product = await prisma.product.findUnique({ where: { id: productId }, include: { store: true } });
  if (!product) throw new Error('Product not found');
  if (product.store.ownerId !== ownerId) throw new Error('Unauthorized');

  return prisma.product.update({
    where: { id: productId },
    data,
  });
};

export const deleteProduct = async (productId: number, ownerId: number) => {
  const product = await prisma.product.findUnique({ where: { id: productId }, include: { store: true } });
  if (!product) throw new Error('Product not found');
  if (product.store.ownerId !== ownerId) throw new Error('Unauthorized');

  return prisma.product.delete({
    where: { id: productId },
  });
};
