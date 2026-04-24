import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as orderService from '../services/order.service';

export const createOrder = async (req: AuthRequest, res: Response) => {
  try {
    const { storeId, items } = req.body;
    if (!storeId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'storeId and valid items array are required' });
    }

    const order = await orderService.createOrder(req.user!.id, parseInt(storeId), items);
    res.status(201).json({ success: true, data: order });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getMyOrders = async (req: AuthRequest, res: Response) => {
  try {
    const orders = await orderService.getCustomerOrders(req.user!.id);
    res.status(200).json({ success: true, data: orders });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStoreOrders = async (req: AuthRequest, res: Response) => {
  try {
    const storeId = parseInt(req.params.storeId as string);
    const orders = await orderService.getStoreOrders(storeId, req.user!.id);
    res.status(200).json({ success: true, data: orders });
  } catch (error: any) {
    res.status(403).json({ success: false, message: error.message });
  }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response) => {
  try {
    const orderId = parseInt(req.params.id as string);
    const { status } = req.body;
    if (!status) return res.status(400).json({ success: false, message: 'Status is required' });

    const updatedOrder = await orderService.updateOrderStatus(orderId, status, req.user!.id);
    
    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`order_${orderId}`).emit('orderStatusUpdated', { orderId, status });
    }

    res.status(200).json({ success: true, data: updatedOrder });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};
