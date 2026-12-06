import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const MANDATORY_POLICIES = [
  "Terms and Conditions",
  "Privacy Policy",
  "Farmer Agreement",
  "Consumer Agreement",
  "Delivery Partner Agreement",
  "Anti-Fraud and Misconduct Policy",
  "Food Safety and Quality Policy",
  "Cancellation Policy",
  "Refund and Replacement Policy",
  "Pricing and Payment Policy",
  "Farmer Settlement Policy",
  "Delivery Partner Payment Policy",
  "Delivery and Transportation Policy",
  "Damage and Compensation Policy",
  "Account Suspension and Termination Policy",
  "Dispute Resolution and Appeal Policy",
  "Grievance Redressal Policy",
  "Data Retention and Deletion Policy",
  "Company Accountability Policy",
  "Prohibited Products and Activities Policy",
  "Insurance and Liability Policy",
  "Emergency Product Recall Policy",
  "Intellectual Property Policy",
  "Fair Marketplace and Non-Discrimination Policy",
  "Security Incident and Data Breach Response Policy",
];

const CORE_AGREEMENTS = [
  {
    slug: "marketplace-terms",
    titleEn: "RythuNest Terms, Privacy & Anti-Fraud Agreement",
    titleTe: "రైతునెస్ట్ నిబంధనలు, గోప్యత & మోస నిరోధక ఒప్పందం",
    version: "1.0-DRAFT",
    status: "DRAFT_PENDING_LEGAL_CLEARANCE",
    summaryEn:
      "Governs direct farm-to-consumer transactions, honest quality grading (Grade A/B/C), accurate weights, zero hidden commissions, and transparent dispute resolution under Indian law.",
    summaryTe:
      "రైతుల నుండి వినియోగదారులకు నేరుగా జరిగే విక్రయాలు, నాణ్యత గ్రేడింగ్ (గ్రేడ్ A/B/C), ఖచ్చితమైన తూకం, దాచిన కమీషన్లు లేకపోవడం మరియు భారతీయ చట్టాల ప్రకారం వివాద పరిష్కారాన్ని నియంత్రిస్తుంది.",
  },
];

export async function GET() {
  const session = await getSession();
  const consents = session
    ? await prisma.userConsent.findMany({
        where: { userId: session.userId },
        orderBy: { acceptedAt: "desc" },
      })
    : [];

  return NextResponse.json({
    policies: MANDATORY_POLICIES,
    agreements: CORE_AGREEMENTS.map((a) => ({
      ...a,
      contentHash: createHash("sha256").update(a.summaryEn + a.version).digest("hex"),
    })),
    consents,
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { agreementId, agreementVersion, language, marketingOptIn } = body as {
    agreementId: string;
    agreementVersion: string;
    language: "en" | "te";
    marketingOptIn: boolean;
  };

  if (!agreementId || !agreementVersion) {
    return NextResponse.json({ error: "Agreement ID and version required" }, { status: 400 });
  }

  const contentHash = createHash("sha256")
    .update(`${agreementId}:${agreementVersion}`)
    .digest("hex");

  const consent = await prisma.userConsent.create({
    data: {
      userId: session.userId,
      userRole: session.role,
      agreementId,
      agreementVersion,
      language: language || "en",
      contentHash,
      marketingOptIn: Boolean(marketingOptIn),
    },
  });

  return NextResponse.json({ consent }, { status: 201 });
}
