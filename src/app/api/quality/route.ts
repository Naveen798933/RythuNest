import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const inspectionSchema = z.object({
  orderId: z.string().min(1),
  batchId: z.string().min(2),
  sealId: z.string().min(2),
  grade: z.enum(["A", "B", "C"]),
  declaredWeightKg: z.number().positive(),
  actualWeightKg: z.number().positive(),
  topMiddleBottomCheck: z.boolean(),
  passed: z.boolean(),
  notes: z.string().optional(),
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("orderId");

  const inspections = await prisma.qualityInspection.findMany({
    where: orderId ? { orderId } : undefined,
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const custodyEvents = await prisma.chainOfCustodyEvent.findMany({
    where: orderId ? { orderId } : undefined,
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  return NextResponse.json({ inspections, custodyEvents });
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || !["DELIVERY_PARTNER", "ADMIN", "FARMER"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = inspectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid inspection data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const weightDiffPct =
      Math.abs(data.declaredWeightKg - data.actualWeightKg) / data.declaredWeightKg;
    const weightMismatch = weightDiffPct > 0.05; // > 5% tolerance

    const inspection = await prisma.$transaction(async (tx) => {
      const created = await tx.qualityInspection.create({
        data: {
          orderId: data.orderId,
          batchId: data.batchId,
          sealId: data.sealId,
          grade: data.grade,
          declaredWeightKg: data.declaredWeightKg,
          actualWeightKg: data.actualWeightKg,
          topMiddleBottomCheck: data.topMiddleBottomCheck,
          passed: data.passed && !weightMismatch,
          inspectorId: session.userId,
          notes: data.notes || (weightMismatch ? "Weight mismatch > 5% detected" : null),
        },
      });

      await tx.order.update({
        where: { id: data.orderId },
        data: { batchId: data.batchId, sealId: data.sealId },
      });

      await tx.chainOfCustodyEvent.create({
        data: {
          orderId: data.orderId,
          stage: "PICKUP_VERIFIED",
          actorId: session.userId,
          sealId: data.sealId,
          weightKg: data.actualWeightKg,
          condition: data.passed && !weightMismatch ? "GOOD" : "DAMAGED",
          notes: `Grade ${data.grade} | Top/Mid/Bot: ${data.topMiddleBottomCheck ? "Checked" : "Skipped"}`,
        },
      });

      return created;
    });

    return NextResponse.json({ inspection, weightMismatch }, { status: 201 });
  } catch (error) {
    console.error("POST /api/quality error:", error);
    return NextResponse.json({ error: "Failed to record quality inspection" }, { status: 500 });
  }
}
