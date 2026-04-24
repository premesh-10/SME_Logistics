import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { Role } from '@prisma/client';
import prisma from '../config/db';
import { AuthRequest } from '../middleware/auth.middleware';
import { Response } from 'express';

const router = Router();

router.use(authenticate);

// GET /api/users/partners - list all delivery partners (for business owners to pick from)
router.get('/partners', authorizeRoles(Role.BUSINESS_OWNER, Role.ADMIN), async (req: AuthRequest, res: Response) => {
  try {
    const partners = await prisma.user.findMany({
      where: { role: 'DELIVERY_PARTNER' },
      select: { id: true, name: true, email: true }
    });
    res.json({ success: true, data: partners });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
