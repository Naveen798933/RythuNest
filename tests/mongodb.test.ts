import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  UserModel,
  FarmerProfileModel,
  CropListingModel,
  OrderModel,
  FinancialLedgerModel,
  UserConsentModel,
} from "../src/models/index.ts";

describe("RythuNest MongoDB Atlas & Mongoose Schemas", () => {
  it("Registers all core Mongoose models", () => {
    assert.ok(UserModel);
    assert.ok(FarmerProfileModel);
    assert.ok(CropListingModel);
    assert.ok(OrderModel);
    assert.ok(FinancialLedgerModel);
    assert.ok(UserConsentModel);
  });

  it("Configures 2dsphere geospatial index on FarmerProfile", () => {
    const indexes = FarmerProfileModel.schema.indexes();
    const has2dSphere = indexes.some(
      ([fields]) => (fields as Record<string, unknown>).location === "2dsphere"
    );
    assert.equal(has2dSphere, true);
  });

  it("Validates OrderModel integer paise fields", () => {
    const doc = new OrderModel({
      orderNumber: "RN-100001",
      buyerId: "507f1f77bcf86cd799439011",
      farmerId: "507f1f77bcf86cd799439012",
      subtotalPaise: 2500,
      deliveryFeePaise: 3600,
      totalAmountPaise: 6100,
    });
    const err = doc.validateSync();
    assert.equal(err, undefined);
  });
});
