import { calculateDistance } from '../utils/geo.utils';

export interface RoutePoint {
  id: number;
  lat: number;
  lng: number;
  name?: string;
}

// Generate all permutations of an array
const permute = (arr: any[]): any[][] => {
  if (arr.length <= 1) return [arr];
  const permutations: any[][] = [];
  for (let i = 0; i < arr.length; i++) {
    const current = arr[i];
    const remaining = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const p of permute(remaining)) {
      permutations.push([current, ...p]);
    }
  }
  return permutations;
};

// Calculate total path distance (Haversine)
const calculatePathDistance = (start: RoutePoint, points: RoutePoint[]) => {
  let totalDist = 0;
  let current = start;
  for (const point of points) {
    totalDist += calculateDistance(current.lat, current.lng, point.lat, point.lng);
    current = point;
  }
  return totalDist;
};

/**
 * Solves the Traveling Salesperson Problem for a small batch of orders.
 * Returns the optimized sequence and distance metrics.
 */
export const optimizeRoute = (startLocation: RoutePoint, deliveryPoints: RoutePoint[]) => {
  if (deliveryPoints.length === 0) {
    return {
      optimizedSequence: [],
      normalDistance: 0,
      optimizedDistance: 0,
      distanceSaved: 0,
      carbonSavedKg: 0
    };
  }

  // 1. Calculate "Normal" distance (chronological sequence)
  const normalDistance = calculatePathDistance(startLocation, deliveryPoints);

  // 2. Generate permutations and find the shortest path
  // (Safe to brute force because N is usually < 10 for delivery batches)
  const allPaths = permute(deliveryPoints);
  
  let bestPath = allPaths[0];
  let minDistance = calculatePathDistance(startLocation, bestPath);

  for (let i = 1; i < allPaths.length; i++) {
    const dist = calculatePathDistance(startLocation, allPaths[i]);
    if (dist < minDistance) {
      minDistance = dist;
      bestPath = allPaths[i];
    }
  }

  const distanceSaved = normalDistance - minDistance;
  
  // Standard emission factor: ~120g CO2 per km for a standard car -> 0.12 kg/km
  const carbonSavedKg = distanceSaved > 0 ? distanceSaved * 0.12 : 0;

  return {
    startLocation,
    optimizedSequence: bestPath,
    normalDistance: parseFloat(normalDistance.toFixed(2)),
    optimizedDistance: parseFloat(minDistance.toFixed(2)),
    distanceSaved: parseFloat(Math.max(0, distanceSaved).toFixed(2)),
    carbonSavedKg: parseFloat(Math.max(0, carbonSavedKg).toFixed(2))
  };
};
