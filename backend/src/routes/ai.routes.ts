import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { Role } from '@prisma/client';
import * as aiController from '../controllers/ai.controller';

const router = Router();

// Protect all AI routes
router.use(authenticate);
router.use(authorizeRoles(Role.BUSINESS_OWNER, Role.ADMIN));

router.get('/demand-insights/:storeId', aiController.getDemandInsights as any);
router.post('/ask/:storeId', aiController.askAI as any);

export default router;
