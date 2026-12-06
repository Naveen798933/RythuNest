import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { convertToKg } from "@/lib/distance";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const { action, confirmedReadyDate, otp } = body as {
      action:
        | "ACCEPT"
        | "REJECT"
        | "CONFIRM_READY"
        | "ASSIGN_DELIVERY"
        | "MARK_IN_TRANSIT"
        | "COMPLETE_DELIVERY"
        | "COMPLETE_PICKUP"
        | "CANCEL";
      confirmedReadyDate?: string;
      otp?: string;
    };

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true, farmer: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (action === "ACCEPT" || action === "REJECT" || action === "CONFIRM_READY" || action === "COMPLETE_PICKUP") {
      if (session.role !== "FARMER" || order.farmer.userId !== session.userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    if (action === "ASSIGN_DELIVERY" || action === "MARK_IN_TRANSIT" || action === "COMPLETE_DELIVERY") {
      if (session.role !== "DELIVERY_PARTNER") {
        return NextResponse.json({ error: "Delivery partner access required" }, { status: 403 });
      }
    }

    if (action === "CANCEL") {
      if (order.buyerId !== session.userId && session.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    if (action === "ACCEPT") {
      const readyDate = confirmedReadyDate
        ? new Date(confirmedReadyDate)
        : new Date(Date.now() + 24 * 60 * 60 * 1000);
      const estimatedDeliveryDate = new Date(
        readyDate.getTime() + (order.distanceKm > 10 ? 2 : 1) * 24 * 60 * 60 * 1000
      );
      const updated = await prisma.order.update({
        where: { id },
        data: {
          status: "ACCEPTED",
          confirmedReadyDate: readyDate,
          estimatedDeliveryDate,
        },
      });
      return NextResponse.json({ order: updated });
    }

    if (action === "CONFIRM_READY") {
      const readyDate = confirmedReadyDate ? new Date(confirmedReadyDate) : new Date();
      const updated = await prisma.order.update({
        where: { id },
        data: {
          status: order.fulfillmentType === "FARM_PICKUP" ? "READY_FOR_PICKUP" : "ACCEPTED",
          confirmedReadyDate: readyDate,
        },
      });
      return NextResponse.json({ order: updated });
    }

    if (action === "REJECT" || action === "CANCEL") {
      const updated = await prisma.$transaction(async (tx) => {
        for (const item of order.items) {
          const kg = convertToKg(item.quantity, item.unit);
          await tx.cropListing.update({
            where: { id: item.cropId },
            data: { reservedQuantityKg: { decrement: kg } },
          });
        }
        return tx.order.update({
          where: { id },
          data: {
            status: action === "REJECT" ? "REJECTED" : "CANCELLED",
            paymentStatus: order.paymentStatus === "PAID" ? "REFUNDED" : order.paymentStatus,
          },
        });
      });
      return NextResponse.json({ order: updated });
    }

    if (action === "ASSIGN_DELIVERY") {
      const updated = await prisma.order.update({
        where: { id },
        data: { deliveryPartnerId: session.userId },
      });
      return NextResponse.json({ order: updated });
    }

    if (action === "MARK_IN_TRANSIT") {
      const updated = await prisma.order.update({
        where: { id },
        data: { status: "IN_TRANSIT" },
      });
      return NextResponse.json({ order: updated });
    }

    if (action === "COMPLETE_DELIVERY" || action === "COMPLETE_PICKUP") {
      const expectedOtp =
        action === "COMPLETE_DELIVERY" ? order.deliveryOtp : order.pickupOtp;
      if (expectedOtp && otp !== expectedOtp) {
        return NextResponse.json({ error: "Invalid OTP" }, { status: 400 });
      }
      const updated = await prisma.$transaction(async (tx) => {
        await tx.farmerProfile.update({
          where: { id: order.farmerId },
          data: { completedOrders: { increment: 1 } },
        });
        if (order.deliveryPartnerId && order.deliveryFee > 0) {
          await tx.deliveryPartnerProfile.updateMany({
            where: { userId: order.deliveryPartnerId },
            data: { earningsTotal: { increment: order.deliveryFee } },
          });
        }
        return tx.order.update({
          where: { id },
          data: { status: "DELIVERED", paymentStatus: "PAID" },
        });
      });
      return NextResponse.json({ order: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
