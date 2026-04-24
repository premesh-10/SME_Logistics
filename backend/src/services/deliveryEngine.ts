import prisma from '../config/db';
import { calculateDistance } from '../utils/geo.utils';
import { optimizeRoute, RoutePoint } from './routing.service';

// --- BITMASK DEFINITIONS ---
// Delivery Partner Capabilities & State
export const PARTNER_FLAGS = {
  IS_ACTIVE:    1 << 0, // 1
  IS_AVAILABLE: 1 << 1, // 2
  HAS_CAR:      1 << 2, // 4
  HAS_BIKE:     1 << 3, // 8
  REGION_NORTH: 1 << 4, // 16
  REGION_SOUTH: 1 << 5, // 32
};

// Order Requirements
export const ORDER_FLAGS = {
  REQUIRES_CAR: 1 << 2, // 4  (Matches HAS_CAR)
  REGION_NORTH: 1 << 4, // 16 (Matches REGION_NORTH)
  REGION_SOUTH: 1 << 5, // 32 (Matches REGION_SOUTH)
};

// --- CORE ENGINE LOGIC ---

/**
 * Groups unassigned orders into logical batches based on geographic proximity.
 * Orders must be within `maxDistanceKm` to be grouped together.
 */
export const generateOptimizedBatches = async (storeId: number, maxDistanceKm: number = 3.0) => {
  // Fetch unassigned orders for a specific store
  const unassignedOrders = await prisma.order.findMany({
    where: {
      storeId,
      status: { in: ['PLACED', 'ACCEPTED'] },
      delivery: null, // No delivery assigned
    },
    include: { items: true, customer: { select: { name: true } }, store: true }
  });

  if (unassignedOrders.length === 0) return [];

  const batches: any[] = [];
  const processedOrderIds = new Set<number>();

  for (const order of unassignedOrders) {
    if (processedOrderIds.has(order.id)) continue;

    // Start a new batch
    const currentBatch = [order];
    processedOrderIds.add(order.id);
    let batchRequirementsMask = order.requirementsMask;

    for (const otherOrder of unassignedOrders) {
      if (processedOrderIds.has(otherOrder.id)) continue;

      const distance = calculateDistance(
        order.deliveryLat, order.deliveryLng,
        otherOrder.deliveryLat, otherOrder.deliveryLng
      );

      // If close enough, add to batch
      if (distance <= maxDistanceKm) {
        currentBatch.push(otherOrder);
        processedOrderIds.add(otherOrder.id);
        batchRequirementsMask |= otherOrder.requirementsMask;
      }
    }

    // Pass batch through TSP Solver to get Distance Savings Metrics
    // We assume the start location is the Store itself (as they pick up from the store)
    const store = unassignedOrders[0].store; // Store info is attached via include (we need to ensure store Lat/Lng exists, but we can use order 1 for now if store coords are missing)
    
    // Using the first order's location as a mock "Store Pickup" location for the TSP start
    const startLocation: RoutePoint = { id: 0, lat: order.deliveryLat - 0.01, lng: order.deliveryLng - 0.01, name: 'Store Pickup' };
    
    const deliveryPoints: RoutePoint[] = currentBatch.map(o => ({
      id: o.id,
      lat: o.deliveryLat,
      lng: o.deliveryLng,
      name: `Order #${o.id}`
    }));

    const routingMetrics = optimizeRoute(startLocation, deliveryPoints);

    batches.push({
      batchId: `BATCH_${order.id}_${Date.now()}`,
      storeId,
      orders: currentBatch,
      aggregateRequirementsMask: batchRequirementsMask,
      primaryLat: order.deliveryLat,
      primaryLng: order.deliveryLng,
      orderCount: currentBatch.length,
      routingMetrics // Inject carbon/distance savings here
    });
  }

  return batches;
};

/**
 * Highly optimized algorithm to find the absolute best Delivery Partner for a batch
 * using Bitwise Operations for instant filtering, followed by distance sorting.
 */
export const findOptimalPartnerForBatch = async (aggregateRequirementsMask: number, batchLat: number, batchLng: number) => {
  // Fetch all delivery partners
  const partners = await prisma.user.findMany({
    where: { role: 'DELIVERY_PARTNER' }
  });

  // 1. Bitwise Filtering
  const eligiblePartners = partners.filter(partner => {
    // Partner MUST be Active and Available
    const isReady = (partner.attributesMask & PARTNER_FLAGS.IS_ACTIVE) && 
                    (partner.attributesMask & PARTNER_FLAGS.IS_AVAILABLE);
    if (!isReady) return false;

    // Partner MUST meet ALL aggregate requirements of the batch
    // e.g. If batch requires (CAR | NORTH), partner must have (CAR | NORTH)
    const meetsRequirements = (partner.attributesMask & aggregateRequirementsMask) === aggregateRequirementsMask;
    
    return meetsRequirements;
  });

  if (eligiblePartners.length === 0) return null;

  // 2. Geospatial Sorting (Find the closest eligible partner)
  const partnersWithDistance = eligiblePartners.map(partner => {
    // If partner has no current location, penalize them with a high distance
    const dist = partner.currentLat && partner.currentLng 
      ? calculateDistance(batchLat, batchLng, partner.currentLat, partner.currentLng)
      : 9999;
    return { ...partner, distanceToBatch: dist };
  });

  // Sort by closest distance
  partnersWithDistance.sort((a, b) => a.distanceToBatch - b.distanceToBatch);

  // Return the best match
  return partnersWithDistance[0];
};

/**
 * Assigns a batch of orders to a delivery partner
 */
export const assignBatchToPartner = async (orderIds: number[], partnerId: number) => {
  const assignments = await Promise.all(
    orderIds.map(orderId => prisma.delivery.create({
      data: {
        orderId,
        partnerId
      }
    }))
  );

  return assignments;
};
