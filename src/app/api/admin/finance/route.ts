import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const [orders, ledgerEntries] = await Promise.all([
    prisma.order.findMany({
      select: {
        id: true,
        orderNumber: true,
        orderType: true,
        status: true,
        subtotal: true,
        deliveryFee: true,
        platformFee: true,
        totalAmount: true,
        paymentStatus: true,
      },
    }),
    prisma.financialLedger.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const activeOrders = orders.filter(
    (o) => o.status !== "CANCELLED" && o.status !== "REJECTED"
  );
  const gmv = activeOrders.reduce((s, o) => s + o.totalAmount, 0);
  const refundedOrders = orders.filter((o) => o.paymentStatus === "REFUNDED");
  const refundRatePct =
    orders.length > 0 ? Math.round((refundedOrders.length / orders.length) * 1000) / 10 : 0;

  // Configurable unit economics assumptions (pilot-validated)
  const totalRevenue = activeOrders.reduce((s, o) => s + o.platformFee + o.deliveryFee * 0.15, 0);
  const gatewayFees = Math.round(gmv * 0.02 * 100) / 100; // ~2% payment gateway
  const supportAndInfra = activeOrders.length * 12; // ₹12/order estimated support & infra
  const totalExpenses = gatewayFees + supportAndInfra;
  const grossProfit = Math.round((totalRevenue - totalExpenses) * 100) / 100;
  const contributionMarginPerOrder =
    activeOrders.length > 0
      ? Math.round((grossProfit / activeOrders.length) * 100) / 100
      : 0;

  const reserveContributions = ledgerEntries
    .filter((l) => l.type === "RESERVE_CONTRIBUTION")
    .reduce((s, l) => s + l.amount, 0);
  const reserveUtilizations = ledgerEntries
    .filter((l) => l.type === "RESERVE_UTILIZATION")
    .reduce((s, l) => s + Math.abs(l.amount), 0);
  const reserveFundBalance = Math.round((reserveContributions - reserveUtilizations) * 100) / 100;

  return NextResponse.json({
    metrics: {
      gmv: Math.round(gmv * 100) / 100,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      grossProfit,
      contributionMarginPerOrder,
      refundRatePct,
      reserveFundBalance,
      activeOrderCount: activeOrders.length,
    },
    ledgerEntries,
  });
}
