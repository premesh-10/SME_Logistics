import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { Role } from '@prisma/client';
import * as storeController from '../controllers/store.controller';

const router = Router();

// Public routes
router.get('/', storeController.getAllStores as any);
router.get('/:id', storeController.getStoreById as any);

// Protected routes for Business Owners
router.use(authenticate);
router.use(authorizeRoles(Role.BUSINESS_OWNER, Role.ADMIN));

router.get('/owner/my-stores', storeController.getMyStores as any);
router.post('/', storeController.createStore as any);
router.put('/:id', storeController.updateStore as any);
router.delete('/:id', storeController.deleteStore as any);

export default router;
