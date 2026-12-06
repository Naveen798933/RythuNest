export interface RiskInput {
  duplicateBankOrDoc: boolean;
  nonEmergencyCancellations: number;
  weightMismatchCount: number;
  recentRefundCount: number;
}

export interface RiskAssessment {
  score: number; // 0-100
  level: "LOW" | "MEDIUM" | "HIGH";
  reasons: string[];
  requiresManualReview: boolean;
}

/**
 * Explainable rule-based fraud risk assessment.
 * Triggers manual administrative review rather than automatic irreversible penalties.
 */
export function assessFraudRisk(input: RiskInput): RiskAssessment {
  let score = 0;
  const reasons: string[] = [];

  if (input.duplicateBankOrDoc) {
    score += 45;
    reasons.push("Duplicate bank account or identity document detected");
  }
  if (input.nonEmergencyCancellations >= 3) {
    score += 25;
    reasons.push("3+ non-emergency confirmed order cancellations");
  }
  if (input.weightMismatchCount >= 2) {
    score += 20;
    reasons.push("2+ verified weight mismatches (>5% variance)");
  }
  if (input.recentRefundCount >= 4) {
    score += 15;
    reasons.push("4+ recent refund claims");
  }

  const bounded = Math.min(100, score);
  const level = bounded >= 60 ? "HIGH" : bounded >= 30 ? "MEDIUM" : "LOW";

  return {
    score: bounded,
    level,
    reasons,
    requiresManualReview: bounded >= 30,
  };
}
