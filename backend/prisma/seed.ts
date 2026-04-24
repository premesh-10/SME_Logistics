import { PrismaClient, Role, OrderStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // 1. Wipe existing data (optional, but good for a fresh demo)
  await prisma.transaction.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.store.deleteMany();
  await prisma.user.deleteMany();

  // 2. Create Users
  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@demo.com',
      password: passwordHash,
      name: 'Platform Admin',
      role: Role.ADMIN,
    }
  });

  const businessOwner = await prisma.user.create({
    data: {
      email: 'business@demo.com',
      password: passwordHash,
      name: 'Tech & Fresh CEO',
      role: Role.BUSINESS_OWNER,
    }
  });

  const deliveryPartner = await prisma.user.create({
    data: {
      email: 'delivery@demo.com',
      password: passwordHash,
      name: 'Speedy Rider',
      role: Role.DELIVERY_PARTNER,
      attributesMask: 7, // Active (1) + Available (2) + Has Car (4)
      currentLat: 51.505,
      currentLng: -0.09,
    }
  });

  const customer1 = await prisma.user.create({
    data: {
      email: 'customer1@demo.com',
      password: passwordHash,
      name: 'Alice Shopper',
      role: Role.CUSTOMER,
    }
  });

  const customer2 = await prisma.user.create({
    data: {
      email: 'customer2@demo.com',
      password: passwordHash,
      name: 'Bob Buyer',
      role: Role.CUSTOMER,
    }
  });

  // 3. Create Stores & Products
  const electronicsStore = await prisma.store.create({
    data: {
      name: 'Tech Haven',
      description: 'The best gadgets in town.',
      ownerId: businessOwner.id,
      products: {
        create: [
          { name: 'Smartphone Pro', description: 'Latest model', price: 999.99 },
          { name: 'Wireless Earbuds', description: 'Noise cancelling', price: 149.99 },
          { name: 'Smart Watch', description: 'Fitness tracker', price: 299.99 },
        ]
      }
    },
    include: { products: true }
  });

  const groceryStore = await prisma.store.create({
    data: {
      name: 'Fresh Groceries',
      description: 'Organic local produce.',
      ownerId: businessOwner.id,
      products: {
        create: [
          { name: 'Organic Apples', description: '1kg bag', price: 4.99 },
          { name: 'Whole Wheat Bread', description: 'Freshly baked', price: 3.49 },
          { name: 'Almond Milk', description: '1L carton', price: 2.99 },
        ]
      }
    },
    include: { products: true }
  });

  // 4. Create Historical Orders
  console.log('Creating mock orders and ledger transactions...');

  const createMockOrder = async (customer: any, store: any, productIndex: number, status: OrderStatus, assignDelivery = false) => {
    const product = store.products[productIndex];
    const quantity = 2;
    const total = product.price * quantity;
    const deliveryFee = 5.0;
    const platformCommission = total * 0.10;
    const businessEarning = total - platformCommission;

    const mockLat = 51.505 + (Math.random() - 0.5) * 0.05;
    const mockLng = -0.09 + (Math.random() - 0.5) * 0.05;

    const order = await prisma.order.create({
      data: {
        customerId: customer.id,
        storeId: store.id,
        total: total,
        status: status,
        deliveryLat: mockLat,
        deliveryLng: mockLng,
        requirementsMask: Math.random() > 0.5 ? 4 : 0,
        items: {
          create: [{ productId: product.id, quantity, price: product.price }]
        },
        transaction: {
          create: {
            totalAmount: total + deliveryFee,
            platformCommission,
            businessEarning,
            deliveryFee,
            status: status === 'DELIVERED' ? 'SETTLED' : 'PENDING'
          }
        }
      }
    });

    if (assignDelivery) {
      await prisma.delivery.create({
        data: {
          orderId: order.id,
          partnerId: deliveryPartner.id,
          completedAt: status === 'DELIVERED' ? new Date() : null
        }
      });
    }
  };

  // Tech Haven Orders
  await createMockOrder(customer1, electronicsStore, 0, OrderStatus.DELIVERED, true);
  await createMockOrder(customer2, electronicsStore, 1, OrderStatus.OUT_FOR_DELIVERY, true);
  await createMockOrder(customer1, electronicsStore, 2, OrderStatus.PLACED, false);
  await createMockOrder(customer2, electronicsStore, 0, OrderStatus.ACCEPTED, false);

  // Grocery Store Orders
  await createMockOrder(customer2, groceryStore, 0, OrderStatus.DELIVERED, true);
  await createMockOrder(customer1, groceryStore, 1, OrderStatus.PLACED, false);
  await createMockOrder(customer2, groceryStore, 2, OrderStatus.PLACED, false);

  console.log('✅ Seed completed successfully!');
  console.log('--- Demo Accounts ---');
  console.log('Admin: admin@demo.com / password123');
  console.log('Business: business@demo.com / password123');
  console.log('Delivery: delivery@demo.com / password123');
  console.log('Customer: customer1@demo.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
