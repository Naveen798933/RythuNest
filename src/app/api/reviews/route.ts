import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const reviewSchema = z.object({
  orderId: z.string().min(1),
  qualityRating: z.number().int().min(1).max(5),
  freshnessRating: z.number().int().min(1).max(5),
  reliabilityRating: z.number().int().min(1).max(5),
  packagingRating: z.number().int().min(1).max(5),
  deliveryRating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const order = await prisma.order.findUnique({
      where: { id: data.orderId },
      include: { review: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.buyerId !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (order.status !== "DELIVERED") {
      return NextResponse.json(
        { error: "Only completed (delivered) purchases can receive verified reviews." },
        { status: 400 }
      );
    }
    if (order.review) {
      return NextResponse.json(
        { error: "You have already reviewed this order." },
        { status: 409 }
      );
    }

    const overallRating =
      Math.round(
        ((data.qualityRating +
          data.freshnessRating +
          data.reliabilityRating +
          data.packagingRating +
          data.deliveryRating) /
          5) *
          10
      ) / 10;

    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          orderId: order.id,
          buyerId: session.userId,
          farmerId: order.farmerId,
          qualityRating: data.qualityRating,
          freshnessRating: data.freshnessRating,
          reliabilityRating: data.reliabilityRating,
          packagingRating: data.packagingRating,
          deliveryRating: data.deliveryRating,
          overallRating,
          comment: data.comment || null,
          isVerifiedPurchase: true,
        },
      });

      const agg = await tx.review.aggregate({
        where: { farmerId: order.farmerId },
        _avg: { overallRating: true },
        _count: { id: true },
      });

      await tx.farmerProfile.update({
        where: { id: order.farmerId },
        data: {
          ratingAvg: Math.round((agg._avg.overallRating || overallRating) * 10) / 10,
          ratingCount: agg._count.id,
        },
      });

      return created;
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error("POST /api/reviews error:", error);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
