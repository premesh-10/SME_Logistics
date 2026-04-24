import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as deliveryService from '../services/delivery.service';
import * as deliveryEngine from '../services/deliveryEngine';
import { optimizeRoute, RoutePoint } from '../services/routing.service';
import { OrderStatus } from '@prisma/client';
import prisma from '../config/db';

export const assignDelivery = async (req: AuthRequest, res: Response) => {
  try {
    const { orderId, partnerId } = req.body;
    if (!orderId || !partnerId) return res.status(400).json({ success: false, message: 'orderId and partnerId are required' });

    const delivery = await deliveryService.assignDelivery(parseInt(orderId as string), parseInt(partnerId as string), req.user!.id);
    res.status(201).json({ success: true, data: delivery });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getMyDeliveries = async (req: AuthRequest, res: Response) => {
  try {
    const deliveries = await deliveryService.getPartnerDeliveries(req.user!.id);
    res.status(200).json({ success: true, data: deliveries });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateDeliveryStatus = async (req: AuthRequest, res: Response) => {
  try {
    const deliveryId = parseInt(req.params.id as string);
    const { status } = req.body;
    
    if (!status) return res.status(400).json({ success: false, message: 'Status is required' });

    const updatedOrder = await deliveryService.updateDeliveryStatus(deliveryId, req.user!.id, status as OrderStatus);
    
    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`order_${updatedOrder.id}`).emit('orderStatusUpdated', { orderId: updatedOrder.id, status });
    }

    res.status(200).json({ success: true, data: updatedOrder });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getOptimizedBatches = async (req: AuthRequest, res: Response) => {
  try {
    const storeId = parseInt(req.query.storeId as string);
    if (!storeId) return res.status(400).json({ success: false, message: 'storeId query param is required' });

    const batches = await deliveryEngine.generateOptimizedBatches(storeId);
    res.status(200).json({ success: true, data: batches });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const autoAssignBatch = async (req: AuthRequest, res: Response) => {
  try {
    const { orderIds, aggregateRequirementsMask, primaryLat, primaryLng } = req.body;
    
    if (!orderIds || !Array.isArray(orderIds)) {
      return res.status(400).json({ success: false, message: 'Invalid orderIds' });
    }

    // 1. Find the best partner using Bitmasking and Haversine Distance
    const optimalPartner = await deliveryEngine.findOptimalPartnerForBatch(aggregateRequirementsMask || 0, primaryLat || 0, primaryLng || 0);

    if (!optimalPartner) {
      return res.status(404).json({ success: false, message: 'No eligible delivery partner found matching the constraints.' });
    }

    // 2. Assign the batch
    const assignments = await deliveryEngine.assignBatchToPartner(orderIds, optimalPartner.id);

    res.status(200).json({ 
      success: true, 
      message: `Assigned batch to ${optimalPartner.name || optimalPartner.email} (Distance: ${optimalPartner.distanceToBatch?.toFixed(2)} km)`,
      data: assignments 
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyRoute = async (req: AuthRequest, res: Response) => {
  try {
    // Find all active deliveries for this partner
    const activeDeliveries = await prisma.delivery.findMany({
      where: { 
        partnerId: req.user!.id,
        order: { status: { in: ['ACCEPTED', 'OUT_FOR_DELIVERY'] } }
      },
      include: {
        order: { include: { store: true, items: { include: { product: true } } } }
      }
    });

    if (activeDeliveries.length === 0) {
      return res.status(200).json({ success: true, data: null });
    }

    // Assume they all belong to the same store/batch for this demo
    const store = activeDeliveries[0].order.store;
    
    // We mock the partner's current location near the first order for demo
    const firstOrder = activeDeliveries[0].order;
    const startLocation: RoutePoint = { 
      id: 0, 
      lat: firstOrder.deliveryLat - 0.02, 
      lng: firstOrder.deliveryLng - 0.02, 
      name: 'Your Location (Store)' 
    };
    
    const deliveryPoints: RoutePoint[] = activeDeliveries.map(d => ({
      id: d.order.id,
      lat: d.order.deliveryLat,
      lng: d.order.deliveryLng,
      name: `Order #${d.order.id}`
    }));

    const routingMetrics = optimizeRoute(startLocation, deliveryPoints);

    res.status(200).json({ 
      success: true, 
      data: {
        deliveries: activeDeliveries,
        route: routingMetrics
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
