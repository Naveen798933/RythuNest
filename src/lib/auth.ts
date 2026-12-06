import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type UserRole =
  | "FARMER"
  | "CUSTOMER"
  | "WHOLESALE"
  | "DELIVERY_PARTNER"
  | "ADMIN";

export interface SessionPayload {
  userId: string;
  role: UserRole;
  name: string;
  phone: string;
}

const COOKIE_NAME = "rythunest_session";

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("CRITICAL: JWT_SECRET environment variable is required in production.");
    }
    return new TextEncoder().encode("rythunest-local-dev-only-secret-do-not-use-in-prod");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.userId || !payload.role) return null;
    return {
      userId: String(payload.userId),
      role: payload.role as UserRole,
      name: String(payload.name || ""),
      phone: String(payload.phone || ""),
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function getSessionCookieName(): string {
  return COOKIE_NAME;
}

export function hasRole(session: SessionPayload | null, allowed: UserRole[]): boolean {
  if (!session) return false;
  return allowed.includes(session.role);
}
