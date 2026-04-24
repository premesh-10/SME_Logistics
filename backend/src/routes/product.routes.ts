import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { Role } from '@prisma/client';
import * as productController from '../controllers/product.controller';

const router = Router();

// All product management requires Business Owner
router.use(authenticate);
router.use(authorizeRoles(Role.BUSINESS_OWNER, Role.ADMIN));

router.post('/', productController.createProduct as any);
router.put('/:id', productController.updateProduct as any);
router.delete('/:id', productController.deleteProduct as any);

export default router;
