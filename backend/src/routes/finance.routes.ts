import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { Role } from '@prisma/client';
import * as financeController from '../controllers/finance.controller';

const router = Router();

router.use(authenticate);

// Unified earnings endpoint
router.get('/earnings', financeController.getEarnings as any);

// Admin only endpoints
router.post('/simulate-settlement', authorizeRoles(Role.ADMIN), financeController.simulateSettlement as any);

export default router;
