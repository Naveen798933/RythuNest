import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const createDisputeSchema = z.object({
  orderId: z.string().min(1),
  category: z.enum([
    "QUALITY_ISSUE",
    "WEIGHT_MISMATCH",
    "NON_DELIVERY",
    "DAMAGE_IN_TRANSIT",
    "FRAUD_SUSPECTED",
  ]),
  description: z.string().min(10),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const disputes = await prisma.disputeCase.findMany({
    where: session.role === "ADMIN" ? undefined : { complainantId: session.userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ disputes });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createDisputeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid dispute" },
      { status: 400 }
    );
  }

  const caseNumber = `CASE-${Date.now().toString().slice(-6)}`;
  const dispute = await prisma.disputeCase.create({
    data: {
      caseNumber,
      orderId: parsed.data.orderId,
      complainantId: session.userId,
      category: parsed.data.category,
      description: parsed.data.description,
      stage: "SUBMITTED",
    },
  });

  return NextResponse.json({ dispute }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id, stage, decision, compensationAmount, appealNotes } = body as {
    id: string;
    stage: string;
    decision?: string;
    compensationAmount?: number;
    appealNotes?: string;
  };

  if (stage === "APPEALED") {
    const updated = await prisma.disputeCase.update({
      where: { id },
      data: { stage: "APPEALED", appealNotes },
    });
    return NextResponse.json({ dispute: updated });
  }

  if (session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required to decide cases" }, { status: 403 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const d = await tx.disputeCase.update({
      where: { id },
      data: {
        stage,
        decision,
        compensationAmount: compensationAmount ?? 0,
      },
    });

    if (compensationAmount && compensationAmount > 0 && stage === "RESOLVED") {
      await tx.financialLedger.create({
        data: {
          orderId: d.orderId,
          type: "RESERVE_UTILIZATION",
          amount: -Math.abs(compensationAmount),
          description: `Compensation for ${d.caseNumber}: ${decision || d.category}`,
          idempotencyKey: `dispute-comp-${d.id}`,
        },
      });
    }

    return d;
  });

  return NextResponse.json({ dispute: updated });
}
