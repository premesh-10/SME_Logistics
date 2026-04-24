import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as financeService from '../services/finance.service';
import { Role } from '@prisma/client';

export const getEarnings = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    let data;

    switch (user.role) {
      case Role.ADMIN:
        data = await financeService.getAdminFinancials();
        break;
      case Role.BUSINESS_OWNER:
        data = await financeService.getBusinessEarnings(user.id);
        break;
      case Role.DELIVERY_PARTNER:
        data = await financeService.getDeliveryEarnings(user.id);
        break;
      default:
        return res.status(403).json({ success: false, message: 'Role not supported for financial data' });
    }

    res.status(200).json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const simulateSettlement = async (req: AuthRequest, res: Response) => {
  try {
    const result = await financeService.settleAllPending();
    res.status(200).json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
