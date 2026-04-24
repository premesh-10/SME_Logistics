import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as aiService from '../services/ai.service';
import prisma from '../config/db';

const verifyOwnership = async (storeId: number, ownerId: number) => {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) throw new Error('Store not found');
  if (store.ownerId !== ownerId) throw new Error('Unauthorized');
};

export const getDemandInsights = async (req: AuthRequest, res: Response) => {
  try {
    const storeId = parseInt(req.params.storeId as string);
    await verifyOwnership(storeId, req.user!.id);

    const insights = await aiService.getDemandInsights(storeId);
    res.status(200).json({ success: true, data: insights });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const askAI = async (req: AuthRequest, res: Response) => {
  try {
    const storeId = parseInt(req.params.storeId as string);
    const { question } = req.body;
    
    if (!question) return res.status(400).json({ success: false, message: 'Question is required' });

    await verifyOwnership(storeId, req.user!.id);

    const answer = await aiService.askAI(storeId, question);
    res.status(200).json({ success: true, data: answer });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
