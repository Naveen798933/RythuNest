import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  validateDeliveryEligibility,
  calculateDeliveryFee,
  convertToKg,
  calculateHaversineKm,
} from "../src/lib/distance.ts";

describe("RythuNest Mandatory Delivery & Pricing Rules", () => {
  it("2. Customer located 5 km away can place a retail delivery order", () => {
    const res = validateDeliveryEligibility({
      distanceKm: 5,
      orderType: "RETAIL",
      fulfillmentType: "DELIVERY",
      quantity: 2,
    });
    assert.equal(res.eligible, true);
  });

  it("3. Customer located exactly 10 km away can place a retail delivery order", () => {
    const res = validateDeliveryEligibility({
      distanceKm: 10,
      orderType: "RETAIL",
      fulfillmentType: "DELIVERY",
      quantity: 1,
    });
    assert.equal(res.eligible, true);
  });

  it("4. Customer located 10.1 km away cannot place a retail delivery order", () => {
    const res = validateDeliveryEligibility({
      distanceKm: 10.1,
      orderType: "RETAIL",
      fulfillmentType: "DELIVERY",
      quantity: 1,
    });
    assert.equal(res.eligible, false);
    assert.ok(res.reason?.includes("10 km"));
  });

  it("5. Customer located 20 km away can choose Farm Pickup with 0 delivery fee", () => {
    const res = validateDeliveryEligibility({
      distanceKm: 20,
      orderType: "RETAIL",
      fulfillmentType: "FARM_PICKUP",
      quantity: 3,
      pickupAvailable: true,
    });
    assert.equal(res.eligible, true);
    assert.equal(
      calculateDeliveryFee({
        distanceKm: 20,
        orderType: "RETAIL",
        fulfillmentType: "FARM_PICKUP",
      }),
      0
    );
  });

  it("6. Customer located 20 km away can request eligible wholesale delivery", () => {
    const res = validateDeliveryEligibility({
      distanceKm: 20,
      orderType: "WHOLESALE",
      fulfillmentType: "DELIVERY",
      quantity: 2,
      minWholesaleQty: 1,
      maxWholesaleDistanceKm: 150,
    });
    assert.equal(res.eligible, true);
  });

  it("7. Wholesale orders below the minimum quantity are rejected", () => {
    const res = validateDeliveryEligibility({
      distanceKm: 20,
      orderType: "WHOLESALE",
      fulfillmentType: "DELIVERY",
      quantity: 1,
      minWholesaleQty: 2,
      maxWholesaleDistanceKm: 150,
    });
    assert.equal(res.eligible, false);
    assert.ok(res.reason?.includes("minimum quantity"));
  });

  it("8. Retail and wholesale units convert accurately to shared kg inventory", () => {
    assert.equal(convertToKg(1, "quintal"), 100);
    assert.equal(convertToKg(1, "tonne"), 1000);
    assert.equal(convertToKg(500, "g"), 0.5);
    assert.equal(convertToKg(2, "kg"), 2);
  });

  it("Calculates Haversine distance accurately", () => {
    const dist = calculateHaversineKm(16.3067, 80.4365, 16.345, 80.4365);
    assert.ok(dist > 4 && dist < 5);
  });
});
