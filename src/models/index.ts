import mongoose from "mongoose";

const { Schema, models, model } = mongoose;

const UserSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, unique: true, sparse: true },
    phone: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["FARMER", "CUSTOMER", "WHOLESALE", "DELIVERY_PARTNER", "ADMIN"],
      default: "CUSTOMER",
    },
    isPhoneVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    preferredLang: { type: String, default: "en" },
  },
  { timestamps: true }
);

const FarmerProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    farmName: { type: String, required: true },
    farmAddress: { type: String, required: true },
    village: { type: String, required: true },
    district: { type: String, required: true },
    state: { type: String, required: true },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
    },
    isVerified: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ["PENDING", "UNDER_REVIEW", "INFO_REQUIRED", "VERIFIED", "REJECTED", "SUSPENDED"],
      default: "PENDING",
    },
    farmerType: {
      type: String,
      enum: ["LANDOWNER", "TENANT", "MARGINAL", "FPO"],
      default: "LANDOWNER",
    },
    trustScore: { type: Number, default: 100 },
    riskScore: { type: Number, default: 0 },
    completedOrders: { type: Number, default: 0 },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);
FarmerProfileSchema.index({ location: "2dsphere" });

const CropListingSchema = new Schema(
  {
    farmerId: { type: Schema.Types.ObjectId, ref: "FarmerProfile", required: true },
    categorySlug: { type: String, required: true },
    name: { type: String, required: true },
    variety: { type: String },
    description: { type: String, required: true },
    images: [{ type: String }],
    qualityGrade: { type: String, default: "Grade A" },
    shelfLifeDays: { type: Number, default: 5 },
    totalQuantityKg: { type: Number, required: true, min: 0 },
    reservedQuantityKg: { type: Number, default: 0, min: 0 },
    isPreHarvest: { type: Boolean, default: false },
    isPaused: { type: Boolean, default: false },
    retailEnabled: { type: Boolean, default: true },
    retailPricePaise: { type: Number, min: 0 },
    retailUnit: { type: String, default: "kg" },
    wholesaleEnabled: { type: Boolean, default: false },
    wholesalePricePaise: { type: Number, min: 0 },
    wholesaleUnit: { type: String, default: "quintal" },
    minWholesaleQty: { type: Number, default: 1 },
    maxWholesaleDistanceKm: { type: Number, default: 150 },
    pickupAvailable: { type: Boolean, default: true },
    deliveryAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);
CropListingSchema.index({ isPaused: 1, categorySlug: 1, createdAt: -1 });
CropListingSchema.index({ name: "text", description: "text" });

const OrderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    buyerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    farmerId: { type: Schema.Types.ObjectId, ref: "FarmerProfile", required: true },
    deliveryPartnerId: { type: Schema.Types.ObjectId, ref: "User" },
    orderType: { type: String, enum: ["RETAIL", "WHOLESALE", "GROUP"], default: "RETAIL" },
    fulfillmentType: { type: String, enum: ["DELIVERY", "FARM_PICKUP"], default: "DELIVERY" },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "READY_FOR_PICKUP", "IN_TRANSIT", "DELIVERED", "CANCELLED", "REJECTED"],
      default: "PENDING",
    },
    distanceKm: { type: Number, default: 0 },
    subtotalPaise: { type: Number, required: true },
    deliveryFeePaise: { type: Number, default: 0 },
    platformFeePaise: { type: Number, default: 0 },
    totalAmountPaise: { type: Number, required: true },
    paymentMethod: { type: String, default: "UPI" },
    paymentStatus: { type: String, enum: ["PENDING", "PAID", "FAILED", "REFUNDED"], default: "PENDING" },
    idempotencyKey: { type: String, unique: true, sparse: true },
    pickupOtp: { type: String },
    deliveryOtp: { type: String },
    batchId: { type: String },
    sealId: { type: String },
  },
  { timestamps: true }
);
OrderSchema.index({ buyerId: 1, createdAt: -1 });
OrderSchema.index({ farmerId: 1, status: 1, createdAt: -1 });

const FinancialLedgerSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
    type: { type: String, required: true },
    amountPaise: { type: Number, required: true },
    description: { type: String, required: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

const UserConsentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userRole: { type: String, required: true },
    agreementId: { type: String, required: true },
    agreementVersion: { type: String, required: true },
    language: { type: String, default: "en" },
    contentHash: { type: String, required: true },
    marketingOptIn: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const UserModel = models.User || model("User", UserSchema);
export const FarmerProfileModel = models.FarmerProfile || model("FarmerProfile", FarmerProfileSchema);
export const CropListingModel = models.CropListing || model("CropListing", CropListingSchema);
export const OrderModel = models.Order || model("Order", OrderSchema);
export const FinancialLedgerModel = models.FinancialLedger || model("FinancialLedger", FinancialLedgerSchema);
export const UserConsentModel = models.UserConsent || model("UserConsent", UserConsentSchema);
export { mongoose };
