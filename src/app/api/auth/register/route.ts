import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSessionToken, getSessionCookieName, type UserRole } from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(10).max(15),
  email: z.string().email().optional().or(z.literal("")),
  password: z.string().min(6),
  role: z.enum(["FARMER", "CUSTOMER", "WHOLESALE", "DELIVERY_PARTNER"]),
  farmName: z.string().optional(),
  farmAddress: z.string().optional(),
  village: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  vehicleType: z.string().optional(),
  capacityKg: z.number().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: data.phone },
          ...(data.email ? [{ email: data.email }] : []),
        ],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "An account with this phone or email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email || null,
        passwordHash,
        role: data.role,
        isPhoneVerified: true, // Sandbox OTP verified
      },
    });

    if (data.role === "FARMER") {
      await prisma.farmerProfile.create({
        data: {
          userId: user.id,
          farmName: data.farmName || `${data.name}'s Farm`,
          farmAddress: data.farmAddress || "Village Main Road",
          village: data.village || "Tadikonda",
          district: data.district || "Guntur",
          state: data.state || "Andhra Pradesh",
          latitude: data.latitude ?? 16.3067,
          longitude: data.longitude ?? 80.4365,
          isVerified: false, // Requires Admin verification
        },
      });
    } else if (data.role === "DELIVERY_PARTNER") {
      await prisma.deliveryPartnerProfile.create({
        data: {
          userId: user.id,
          vehicleType: data.vehicleType || "TWO_WHEELER",
          capacityKg: data.capacityKg ?? 50,
          isVerified: false,
        },
      });
    }

    const token = await signSessionToken({
      userId: user.id,
      role: user.role as UserRole,
      name: user.name,
      phone: user.phone,
    });

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 }
    );

    response.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
