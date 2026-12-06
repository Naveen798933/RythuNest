export interface RecommendableCrop {
  id: string;
  distanceKm: number;
  availableQuantityKg: number;
  shelfLifeDays: number;
  farmerRatingAvg: number;
  isNewFarmer?: boolean;
}

/**
 * Deterministic, fair recommendation scorer.
 * Balances proximity, freshness, and reliability while giving new farmers
 * a fair baseline score so they are not starved of visibility.
 */
export function scoreCropRecommendation(crop: RecommendableCrop): number {
  if (crop.availableQuantityKg <= 0) return -1;
  const distanceScore = Math.max(0, 50 - crop.distanceKm * 2.5);
  const freshnessScore = crop.shelfLifeDays <= 3 ? 20 : 10;
  const ratingScore = crop.isNewFarmer ? 20 : crop.farmerRatingAvg * 5;
  return Math.round((distanceScore + freshnessScore + ratingScore) * 10) / 10;
}
