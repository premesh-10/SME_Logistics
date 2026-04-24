import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { Role } from '@prisma/client';
import * as deliveryController from '../controllers/delivery.controller';

const router = Router();

// All delivery routes require authentication
router.use(authenticate);

// Business Owner / Admin endpoints
router.post('/assign', authorizeRoles(Role.BUSINESS_OWNER, Role.ADMIN), deliveryController.assignDelivery as any);
router.get('/engine/batches', authorizeRoles(Role.BUSINESS_OWNER, Role.ADMIN), deliveryController.getOptimizedBatches as any);
router.post('/engine/assign', authorizeRoles(Role.BUSINESS_OWNER, Role.ADMIN), deliveryController.autoAssignBatch as any);

// Delivery Partner endpoints
router.get('/my-deliveries', authorizeRoles(Role.DELIVERY_PARTNER), deliveryController.getMyDeliveries as any);
router.get('/my-route', authorizeRoles(Role.DELIVERY_PARTNER), deliveryController.getMyRoute as any);
router.put('/:id/status', authorizeRoles(Role.DELIVERY_PARTNER), deliveryController.updateDeliveryStatus as any);

export default router;
