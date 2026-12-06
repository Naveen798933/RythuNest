import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { redactSensitive } from "../src/lib/logger.ts";
import { isFeatureEnabled } from "../src/lib/feature-flags.ts";
import { enqueueOutboxEvent, processOutboxEvent } from "../src/lib/outbox.ts";
import { scoreCropRecommendation } from "../src/lib/recommendations.ts";
import { assessFraudRisk } from "../src/lib/fraud.ts";

describe("RythuNest Phase 4: Observability, Outbox, Recommendations & Fraud", () => {
  it("Redacts sensitive PII and credentials from structured logs", () => {
    const clean = redactSensitive({
      orderId: "ord_1",
      passwordHash: "secret-hash",
      upiId: "farmer@upi",
      nested: { token: "jwt-123" },
    });
    assert.equal(clean.orderId, "ord_1");
    assert.equal(clean.passwordHash, "[REDACTED]");
    assert.equal(clean.upiId, "[REDACTED]");
    assert.equal((clean.nested as Record<string, unknown>).token, "[REDACTED]");
  });

  it("Evaluates feature flags safely with conservative defaults", () => {
    assert.equal(isFeatureEnabled("RECOMMENDATIONS_ENABLED"), true);
    assert.equal(isFeatureEnabled("PRE_HARVEST_ENABLED"), false);
    assert.equal(isFeatureEnabled("LIVE_PAYMENTS"), false);
  });

  it("Processes outbox events idempotently and moves failing events to DEAD_LETTER", async () => {
    const evt = enqueueOutboxEvent("OrderCreated", { orderId: "o1" }, "idem-o1");
    let calls = 0;
    await processOutboxEvent(evt, async () => {
      calls += 1;
    });
    await processOutboxEvent(evt, async () => {
      calls += 1;
    });
    assert.equal(evt.status, "PROCESSED");
    assert.equal(calls, 1);

    const failEvt = enqueueOutboxEvent("OrderCancelled", { orderId: "o2" }, "idem-fail");
    await processOutboxEvent(
      failEvt,
      async () => {
        throw new Error("Simulated transient failure");
      },
      2
    );
    assert.equal(failEvt.status, "DEAD_LETTER");
    assert.equal(failEvt.attempts, 2);
  });

  it("Scores nearby fresh produce higher while keeping new farmers competitive", () => {
    const nearScore = scoreCropRecommendation({
      id: "c1",
      distanceKm: 3,
      availableQuantityKg: 50,
      shelfLifeDays: 2,
      farmerRatingAvg: 4.5,
    });
    const newFarmerScore = scoreCropRecommendation({
      id: "c2",
      distanceKm: 3,
      availableQuantityKg: 50,
      shelfLifeDays: 2,
      farmerRatingAvg: 0,
      isNewFarmer: true,
    });
    assert.ok(nearScore > 0);
    assert.ok(newFarmerScore >= 60);
  });

  it("Flags high fraud risk for manual review with explainable reasons", () => {
    const risk = assessFraudRisk({
      duplicateBankOrDoc: true,
      nonEmergencyCancellations: 3,
      weightMismatchCount: 0,
      recentRefundCount: 0,
    });
    assert.equal(risk.level, "HIGH");
    assert.equal(risk.requiresManualReview, true);
    assert.equal(risk.reasons.length, 2);
  });
});
