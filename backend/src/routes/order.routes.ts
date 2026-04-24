import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { Role } from '@prisma/client';
import * as orderController from '../controllers/order.controller';

const router = Router();

// All order routes require authentication
router.use(authenticate);

// Customer routes
router.post('/', orderController.createOrder as any);
router.get('/my-orders', orderController.getMyOrders as any);

// Business Owner routes
router.get('/store/:storeId', authorizeRoles(Role.BUSINESS_OWNER, Role.ADMIN), orderController.getStoreOrders as any);
router.put('/:id/status', authorizeRoles(Role.BUSINESS_OWNER, Role.ADMIN, Role.DELIVERY_PARTNER), orderController.updateOrderStatus as any);

export default router;
