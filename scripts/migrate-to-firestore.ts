import { PrismaClient } from "@prisma/client";
import { encodeGeohash, toPaise } from "../src/lib/geohash.ts";

const prisma = new PrismaClient();
const isExecute = process.argv.includes("--execute");

async function main() {
  console.log(
    `RythuNest SQLite -> Firestore Migration (${isExecute ? "EXECUTE" : "DRY-RUN"})`
  );

  const [users, farmers, crops, orders, ledger, consents] = await Promise.all([
    prisma.user.findMany(),
    prisma.farmerProfile.findMany(),
    prisma.cropListing.findMany(),
    prisma.order.findMany({ include: { items: true } }),
    prisma.financialLedger.findMany(),
    prisma.userConsent.findMany(),
  ]);

  console.log("Record counts discovered in SQLite:");
  console.log(`  users: ${users.length}`);
  console.log(`  farmers: ${farmers.length}`);
  console.log(`  crops: ${crops.length}`);
  console.log(`  orders: ${orders.length}`);
  console.log(`  financialLedger: ${ledger.length}`);
  console.log(`  userConsents: ${consents.length}`);

  if (!isExecute) {
    console.log("Dry-run complete. Pass --execute with FIRESTORE_EMULATOR_HOST or credentials to write.");
    return;
  }

  const { getAdminDb } = await import("../src/lib/firebase-admin.ts");
  const db = getAdminDb();

  const batch = db.batch();
  for (const u of users) {
    batch.set(
      db.collection("users").doc(u.id),
      {
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        isPhoneVerified: u.isPhoneVerified,
        isActive: u.isActive,
        preferredLang: u.preferredLang,
        createdAt: u.createdAt.toISOString(),
      },
      { merge: true }
    );
  }

  for (const f of farmers) {
    batch.set(
      db.collection("farmers").doc(f.id),
      {
        userId: f.userId,
        farmName: f.farmName,
        village: f.village,
        district: f.district,
        state: f.state,
        latitude: f.latitude,
        longitude: f.longitude,
        geohash: encodeGeohash(f.latitude, f.longitude),
        isVerified: f.isVerified,
        verificationStatus: f.verificationStatus,
        farmerType: f.farmerType,
        trustScore: f.trustScore,
        ratingAvg: f.ratingAvg,
        ratingCount: f.ratingCount,
      },
      { merge: true }
    );
  }

  for (const o of orders) {
    batch.set(
      db.collection("orders").doc(o.id),
      {
        orderNumber: o.orderNumber,
        buyerId: o.buyerId,
        farmerId: o.farmerId,
        orderType: o.orderType,
        fulfillmentType: o.fulfillmentType,
        status: o.status,
        subtotalPaise: toPaise(o.subtotal),
        deliveryFeePaise: toPaise(o.deliveryFee),
        totalAmountPaise: toPaise(o.totalAmount),
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt.toISOString(),
      },
      { merge: true }
    );
  }

  await batch.commit();
  console.log("Firestore migration batch committed successfully.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
