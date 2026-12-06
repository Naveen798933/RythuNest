import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { calculateHaversineKm, MAX_RETAIL_DELIVERY_KM } from "@/lib/distance";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const mode = searchParams.get("mode") || "RETAIL"; // RETAIL | WHOLESALE
    const search = searchParams.get("search")?.trim() || "";
    const preHarvest = searchParams.get("preHarvest") === "true";
    const lat = parseFloat(searchParams.get("lat") || "16.345");
    const lng = parseFloat(searchParams.get("lng") || "80.4365");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "24", 10)));

    const crops = await prisma.cropListing.findMany({
      skip: (page - 1) * limit,
      take: limit,
      where: {
        isPaused: false,
        ...(preHarvest ? { isPreHarvest: true } : {}),
        ...(mode === "WHOLESALE"
          ? { wholesaleEnabled: true }
          : { retailEnabled: true }),
        ...(category && category !== "all"
          ? { category: { slug: category } }
          : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { variety: { contains: search } },
                { description: { contains: search } },
              ],
            }
          : {}),
      },
      include: {
        category: true,
        farmer: {
          include: {
            user: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const enriched = crops.map((crop) => {
      const distanceKm = calculateHaversineKm(
        lat,
        lng,
        crop.farmer.latitude,
        crop.farmer.longitude
      );
      const retailDeliveryEligible =
        crop.deliveryAvailable && distanceKm <= MAX_RETAIL_DELIVERY_KM;
      const wholesaleDeliveryEligible =
        crop.deliveryAvailable &&
        crop.wholesaleEnabled &&
        distanceKm <= crop.maxWholesaleDistanceKm;

      return {
        ...crop,
        images: JSON.parse(crop.imagesJson || "[]"),
        availableQuantityKg: Math.max(0, crop.totalQuantityKg - crop.reservedQuantityKg),
        distanceKm,
        retailDeliveryEligible,
        wholesaleDeliveryEligible,
      };
    });

    return NextResponse.json({ crops: enriched });
  } catch (error) {
    console.error("GET /api/crops error:", error);
    return NextResponse.json({ error: "Failed to load crops" }, { status: 500 });
  }
}

const createCropSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2),
  variety: z.string().optional(),
  description: z.string().min(5),
  imageUrl: z.string().optional(),
  qualityGrade: z.string().default("Grade A"),
  storageReq: z.string().optional(),
  shelfLifeDays: z.number().int().min(1).default(5),
  totalQuantityKg: z.number().positive(),
  isPreHarvest: z.boolean().default(false),
  expectedHarvestDate: z.string().optional(),
  retailEnabled: z.boolean().default(true),
  retailPrice: z.number().positive().optional(),
  retailUnit: z.string().default("kg"),
  wholesaleEnabled: z.boolean().default(false),
  wholesalePrice: z.number().positive().optional(),
  wholesaleUnit: z.string().default("quintal"),
  minWholesaleQty: z.number().positive().default(1),
  maxWholesaleDistanceKm: z.number().positive().default(150),
  pickupAvailable: z.boolean().default(true),
  deliveryAvailable: z.boolean().default(true),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "FARMER") {
      return NextResponse.json({ error: "Farmer access required" }, { status: 403 });
    }

    const farmer = await prisma.farmerProfile.findUnique({
      where: { userId: session.userId },
    });

    if (!farmer) {
      return NextResponse.json({ error: "Farmer profile not found" }, { status: 404 });
    }

    if (!farmer.isVerified) {
      return NextResponse.json(
        { error: "Your farm must be verified by an administrator before publishing crops." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = createCropSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid crop data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.isPreHarvest) {
      return NextResponse.json(
        {
          error:
            "Pre-harvest bookings are disabled in this version. Only harvested, ready-for-sale produce with available stock can be listed.",
        },
        { status: 400 }
      );
    }

    const crop = await prisma.cropListing.create({
      data: {
        farmerId: farmer.id,
        categoryId: data.categoryId,
        name: data.name,
        variety: data.variety,
        description: data.description,
        imagesJson: JSON.stringify(
          data.imageUrl
            ? [data.imageUrl]
            : ["https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80"]
        ),
        qualityGrade: data.qualityGrade,
        storageReq: data.storageReq,
        shelfLifeDays: data.shelfLifeDays,
        totalQuantityKg: data.totalQuantityKg,
        harvestDate: data.isPreHarvest ? null : new Date(),
        expectedHarvestDate: data.expectedHarvestDate
          ? new Date(data.expectedHarvestDate)
          : null,
        isPreHarvest: data.isPreHarvest,
        retailEnabled: data.retailEnabled,
        retailPrice: data.retailPrice ?? null,
        retailUnit: data.retailUnit,
        wholesaleEnabled: data.wholesaleEnabled,
        wholesalePrice: data.wholesalePrice ?? null,
        wholesaleUnit: data.wholesaleUnit,
        minWholesaleQty: data.minWholesaleQty,
        maxWholesaleDistanceKm: data.maxWholesaleDistanceKm,
        pickupAvailable: data.pickupAvailable,
        deliveryAvailable: data.deliveryAvailable,
      },
    });

    return NextResponse.json({ crop }, { status: 201 });
  } catch (error) {
    console.error("POST /api/crops error:", error);
    return NextResponse.json({ error: "Failed to create crop listing" }, { status: 500 });
  }
}
