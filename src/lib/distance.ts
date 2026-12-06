export const MAX_RETAIL_DELIVERY_KM = 10.0;

export interface DeliveryEligibilityInput {
  distanceKm: number;
  orderType: "RETAIL" | "WHOLESALE" | "GROUP";
  fulfillmentType: "DELIVERY" | "FARM_PICKUP";
  quantity: number;
  minWholesaleQty?: number;
  maxWholesaleDistanceKm?: number;
  pickupAvailable?: boolean;
  deliveryAvailable?: boolean;
}

export interface DeliveryEligibilityResult {
  eligible: boolean;
  reason?: string;
}

/**
 * Haversine formula to compute great-circle distance in kilometres.
 */
export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

/**
 * Enforces RythuNest's critical distance & delivery business rules on both
 * frontend and backend.
 */
export function validateDeliveryEligibility(
  input: DeliveryEligibilityInput
): DeliveryEligibilityResult {
  const {
    distanceKm,
    orderType,
    fulfillmentType,
    quantity,
    minWholesaleQty = 1,
    maxWholesaleDistanceKm = 150,
    pickupAvailable = true,
    deliveryAvailable = true,
  } = input;

  if (distanceKm < 0 || Number.isNaN(distanceKm)) {
    return { eligible: false, reason: "Invalid delivery distance." };
  }

  if (fulfillmentType === "FARM_PICKUP") {
    if (!pickupAvailable) {
      return { eligible: false, reason: "Farm pickup is not enabled for this crop." };
    }
    return { eligible: true };
  }

  // Fulfillment is DELIVERY
  if (!deliveryAvailable) {
    return {
      eligible: false,
      reason: "Delivery is not enabled for this crop. Please select Farm Pickup.",
    };
  }

  if (orderType === "RETAIL") {
    if (distanceKm > MAX_RETAIL_DELIVERY_KM) {
      return {
        eligible: false,
        reason: `Retail delivery is only available within ${MAX_RETAIL_DELIVERY_KM} km (your distance: ${distanceKm} km). Please choose Farm Pickup instead.`,
      };
    }
    return { eligible: true };
  }

  if (orderType === "WHOLESALE") {
    if (quantity < minWholesaleQty) {
      return {
        eligible: false,
        reason: `Wholesale orders require a minimum quantity of ${minWholesaleQty}.`,
      };
    }
    if (distanceKm > maxWholesaleDistanceKm) {
      return {
        eligible: false,
        reason: `Wholesale delivery exceeds maximum serviceable distance of ${maxWholesaleDistanceKm} km.`,
      };
    }
    return { eligible: true };
  }

  // GROUP order
  if (distanceKm > 25) {
    return {
      eligible: false,
      reason: "Group buying delivery is limited to 25 km from the farm.",
    };
  }

  return { eligible: true };
}

export function calculateDeliveryFee(params: {
  distanceKm: number;
  orderType: "RETAIL" | "WHOLESALE" | "GROUP";
  fulfillmentType: "DELIVERY" | "FARM_PICKUP";
}): number {
  if (params.fulfillmentType === "FARM_PICKUP") return 0;
  if (params.orderType === "RETAIL") {
    return Math.round(20 + params.distanceKm * 4);
  }
  if (params.orderType === "GROUP") {
    return Math.round(40 + params.distanceKm * 5);
  }
  // WHOLESALE
  return Math.round(150 + params.distanceKm * 12);
}

export function convertToKg(quantity: number, unit: string): number {
  switch (unit.toLowerCase()) {
    case "kg":
      return quantity;
    case "g":
      return quantity / 1000;
    case "quintal":
      return quantity * 100;
    case "tonne":
      return quantity * 1000;
    case "crate":
      return quantity * 20;
    case "bag":
      return quantity * 50;
    case "dozen":
      return quantity * 1.2;
    case "bunch":
      return quantity * 0.25;
    case "packet":
    case "item":
      return quantity * 0.5;
    default:
      return quantity;
  }
}

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
