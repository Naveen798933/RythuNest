import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const groupBuys = await prisma.groupBuy.findMany({
    include: {
      crop: {
        include: {
          farmer: { select: { farmName: true, village: true, district: true } },
        },
      },
      members: { select: { userId: true, quantityKg: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ groupBuys });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { groupBuyId, quantityKg } = body as {
    groupBuyId: string;
    quantityKg: number;
  };

  if (!groupBuyId || !quantityKg || quantityKg <= 0) {
    return NextResponse.json({ error: "Invalid group buy join request" }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.groupBuyMember.create({
      data: { groupBuyId, userId: session.userId, quantityKg },
    });
    const gb = await tx.groupBuy.update({
      where: { id: groupBuyId },
      data: { currentQtyKg: { increment: quantityKg } },
    });
    if (gb.currentQtyKg >= gb.targetQtyKg && gb.status === "OPEN") {
      return tx.groupBuy.update({
        where: { id: groupBuyId },
        data: { status: "CONFIRMED" },
      });
    }
    return gb;
  });

  return NextResponse.json({ groupBuy: updated });
}
