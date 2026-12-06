import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const [farmers, deliveryPartners, orders, auditLogs] = await Promise.all([
    prisma.farmerProfile.findMany({
      include: { user: { select: { name: true, phone: true, email: true, isActive: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.deliveryPartnerProfile.findMany({
      include: { user: { select: { name: true, phone: true, isActive: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      select: { id: true, status: true, totalAmount: true, subtotal: true, createdAt: true },
    }),
    prisma.auditLog.findMany({
      take: 30,
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { name: true, role: true } } },
    }),
  ]);

  const totalGmv = orders
    .filter((o) => o.status !== "CANCELLED" && o.status !== "REJECTED")
    .reduce((acc, o) => acc + o.totalAmount, 0);

  return NextResponse.json({
    stats: {
      totalFarmers: farmers.length,
      verifiedFarmers: farmers.filter((f) => f.isVerified).length,
      totalDeliveryPartners: deliveryPartners.length,
      totalOrders: orders.length,
      totalGmv,
    },
    farmers,
    deliveryPartners,
    auditLogs,
  });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const body = await request.json();
  const { targetType, targetId, isVerified } = body as {
    targetType: "FARMER" | "DELIVERY_PARTNER";
    targetId: string;
    isVerified: boolean;
  };

  if (targetType === "FARMER") {
    const updated = await prisma.farmerProfile.update({
      where: { id: targetId },
      data: { isVerified },
    });
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: isVerified ? "VERIFY_FARMER" : "UNVERIFY_FARMER",
        entityType: "FarmerProfile",
        entityId: targetId,
      },
    });
    return NextResponse.json({ farmer: updated });
  }

  const updated = await prisma.deliveryPartnerProfile.update({
    where: { id: targetId },
    data: { isVerified },
  });
  await prisma.auditLog.create({
    data: {
      actorId: session.userId,
      action: isVerified ? "VERIFY_DELIVERY_PARTNER" : "UNVERIFY_DELIVERY_PARTNER",
      entityType: "DeliveryPartnerProfile",
      entityId: targetId,
    },
  });
  return NextResponse.json({ deliveryPartner: updated });
}
