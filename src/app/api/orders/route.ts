import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  calculateDeliveryFee,
  calculateHaversineKm,
  convertToKg,
  generateOtp,
  validateDeliveryEligibility,
} from "@/lib/distance";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let whereClause = {};
  if (session.role === "CUSTOMER" || session.role === "WHOLESALE") {
    whereClause = { buyerId: session.userId };
  } else if (session.role === "FARMER") {
    const farmer = await prisma.farmerProfile.findUnique({
      where: { userId: session.userId },
    });
    if (!farmer) return NextResponse.json({ orders: [] });
    whereClause = { farmerId: farmer.id };
  } else if (session.role === "DELIVERY_PARTNER") {
    whereClause = {
      OR: [
        { deliveryPartnerId: session.userId },
        { fulfillmentType: "DELIVERY", status: "ACCEPTED", deliveryPartnerId: null },
      ],
    };
  }

  const orders = await prisma.order.findMany({
    where: whereClause,
    include: {
      buyer: { select: { id: true, name: true, phone: true } },
      farmer: {
        select: {
          id: true,
          farmName: true,
          farmAddress: true,
          village: true,
          district: true,
          user: { select: { name: true } },
        },
      },
      deliveryAddress: true,
      items: { include: { crop: true } },
      review: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}

const createOrderSchema = z.object({
  cropId: z.string().min(1),
  quantity: z.number().positive(),
  orderType: z.enum(["RETAIL", "WHOLESALE", "GROUP"]).default("RETAIL"),
  fulfillmentType: z.enum(["DELIVERY", "FARM_PICKUP"]).default("DELIVERY"),
  deliveryAddressId: z.string().optional(),
  paymentMethod: z.enum(["UPI", "CARD", "NETBANKING", "COD", "PAY_AT_FARM"]).default("UPI"),
  simulatePaymentFailure: z.boolean().optional(),
  idempotencyKey: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order request" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Idempotency check
    if (data.idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey: data.idempotencyKey },
      });
      if (existing) {
        return NextResponse.json({ order: existing }, { status: 200 });
      }
    }

    // Payment failure simulation (must NOT confirm order or reserve inventory)
    if (data.simulatePaymentFailure) {
      return NextResponse.json(
        { error: "Payment failed at gateway. Order was not confirmed." },
        { status: 402 }
      );
    }

    const crop = await prisma.cropListing.findUnique({
      where: { id: data.cropId },
      include: { farmer: true },
    });

    if (!crop || crop.isPaused) {
      return NextResponse.json({ error: "Crop listing unavailable" }, { status: 404 });
    }

    let distanceKm = 0;
    if (data.fulfillmentType === "DELIVERY") {
      if (!data.deliveryAddressId) {
        return NextResponse.json(
          { error: "Delivery address is required for home delivery" },
          { status: 400 }
        );
      }
      const address = await prisma.customerAddress.findFirst({
        where: { id: data.deliveryAddressId, userId: session.userId },
      });
      if (!address) {
        return NextResponse.json({ error: "Delivery address not found" }, { status: 404 });
      }
      distanceKm = calculateHaversineKm(
        crop.farmer.latitude,
        crop.farmer.longitude,
        address.latitude,
        address.longitude
      );
    }

    // Enforce critical business rules on the backend
    const eligibility = validateDeliveryEligibility({
      distanceKm,
      orderType: data.orderType,
      fulfillmentType: data.fulfillmentType,
      quantity: data.quantity,
      minWholesaleQty: crop.minWholesaleQty,
      maxWholesaleDistanceKm: crop.maxWholesaleDistanceKm,
      pickupAvailable: crop.pickupAvailable,
      deliveryAvailable: crop.deliveryAvailable,
    });

    if (!eligibility.eligible) {
      return NextResponse.json({ error: eligibility.reason }, { status: 400 });
    }

    const unit =
      data.orderType === "WHOLESALE" ? crop.wholesaleUnit : crop.retailUnit;
    const unitPrice =
      data.orderType === "WHOLESALE"
        ? crop.wholesalePrice || 0
        : crop.retailPrice || 0;

    if (unitPrice <= 0) {
      return NextResponse.json(
        { error: `Pricing not configured for ${data.orderType} mode` },
        { status: 400 }
      );
    }

    const requiredKg = convertToKg(data.quantity, unit);
    const subtotal = Math.round(data.quantity * unitPrice * 100) / 100;
    const deliveryFee = calculateDeliveryFee({
      distanceKm,
      orderType: data.orderType,
      fulfillmentType: data.fulfillmentType,
    });
    const platformFee = 0; // Zero hidden commission
    const taxAmount = 0; // Fresh agricultural produce GST exempt
    const totalAmount = Math.round((subtotal + deliveryFee + platformFee + taxAmount) * 100) / 100;

    // Transaction-safe inventory reservation
    const order = await prisma.$transaction(async (tx) => {
      const freshCrop = await tx.cropListing.findUnique({
        where: { id: crop.id },
      });
      if (!freshCrop) throw new Error("Crop not found");
      const availableKg = freshCrop.totalQuantityKg - freshCrop.reservedQuantityKg;
      if (availableKg < requiredKg) {
        throw new Error(
          `Insufficient inventory. Available: ${availableKg.toFixed(2)} kg, Requested: ${requiredKg.toFixed(2)} kg`
        );
      }

      await tx.cropListing.update({
        where: { id: crop.id },
        data: { reservedQuantityKg: { increment: requiredKg } },
      });

      const orderNumber = `RN-${Date.now().toString().slice(-6)}-${Math.floor(
        100 + Math.random() * 900
      )}`;

      return tx.order.create({
        data: {
          orderNumber,
          buyerId: session.userId,
          farmerId: crop.farmerId,
          orderType: data.orderType,
          fulfillmentType: data.fulfillmentType,
          status: "PENDING",
          deliveryAddressId: data.deliveryAddressId || null,
          distanceKm,
          subtotal,
          deliveryFee,
          platformFee,
          taxAmount,
          totalAmount,
          paymentMethod: data.paymentMethod,
          paymentStatus:
            data.paymentMethod === "COD" || data.paymentMethod === "PAY_AT_FARM"
              ? "PENDING"
              : "PAID",
          idempotencyKey: data.idempotencyKey || null,
          pickupOtp: data.fulfillmentType === "FARM_PICKUP" ? generateOtp() : null,
          deliveryOtp: data.fulfillmentType === "DELIVERY" ? generateOtp() : null,
          items: {
            create: {
              cropId: crop.id,
              quantity: data.quantity,
              unit,
              unitPrice,
              totalPrice: subtotal,
            },
          },
        },
        include: { items: true },
      });
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to place order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
