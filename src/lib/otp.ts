import { randomInt } from "node:crypto";

interface OtpRecord {
  code: string;
  expiresAt: number;
  attempts: number;
  used: boolean;
}

const otpStore = new Map<string, OtpRecord>();
const MAX_ATTEMPTS = 3;
const OTP_TTL_MS = 5 * 60 * 1000;

export function issueOtp(phone: string, purpose: "REGISTRATION" | "LOGIN"): string {
  const code = randomInt(100000, 999999).toString();
  otpStore.set(`${purpose}:${phone}`, {
    code,
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    used: false,
  });
  return code;
}

export function verifyOtp(
  phone: string,
  purpose: "REGISTRATION" | "LOGIN",
  submittedCode: string
): { valid: boolean; reason?: string } {
  const key = `${purpose}:${phone}`;
  const record = otpStore.get(key);

  if (!record) {
    return { valid: false, reason: "No active OTP found." };
  }
  if (record.used) {
    return { valid: false, reason: "OTP has already been used." };
  }
  if (Date.now() > record.expiresAt) {
    otpStore.delete(key);
    return { valid: false, reason: "OTP has expired." };
  }
  if (record.attempts >= MAX_ATTEMPTS) {
    return { valid: false, reason: "Maximum OTP verification attempts exceeded." };
  }

  record.attempts += 1;
  if (record.code !== submittedCode) {
    return { valid: false, reason: "Invalid OTP code." };
  }

  record.used = true;
  return { valid: true };
}
