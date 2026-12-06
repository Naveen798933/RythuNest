import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit } from "../src/lib/rate-limit.ts";
import { issueOtp, verifyOtp } from "../src/lib/otp.ts";
import {
  validateUploadFile,
  createSignedPrivateUrl,
  verifySignedPrivateUrl,
} from "../src/lib/storage.ts";

describe("RythuNest Phase 3: Security, Rate Limiting, OTP & Storage", () => {
  it("Enforces sliding-window rate limits", () => {
    const key = `test-ip-${Date.now()}`;
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, false);
  });

  it("Issues OTP, verifies once, and blocks replay", () => {
    const phone = "9876543210";
    const code = issueOtp(phone, "LOGIN");
    assert.equal(verifyOtp(phone, "LOGIN", code).valid, true);
    assert.equal(verifyOtp(phone, "LOGIN", code).valid, false); // Replay blocked
  });

  it("Blocks OTP after 3 failed attempts", () => {
    const phone = "9876543211";
    issueOtp(phone, "REGISTRATION");
    assert.equal(verifyOtp(phone, "REGISTRATION", "000000").valid, false);
    assert.equal(verifyOtp(phone, "REGISTRATION", "000000").valid, false);
    assert.equal(verifyOtp(phone, "REGISTRATION", "000000").valid, false);
    const fourth = verifyOtp(phone, "REGISTRATION", "000000");
    assert.equal(fourth.valid, false);
    assert.ok(fourth.reason?.includes("Maximum"));
  });

  it("Rejects executable uploads and oversized files", () => {
    assert.equal(
      validateUploadFile({
        mimeType: "application/x-msdownload",
        sizeBytes: 1024,
        fileName: "malware.exe",
      }).valid,
      false
    );
    assert.equal(
      validateUploadFile({
        mimeType: "image/jpeg",
        sizeBytes: 10 * 1024 * 1024,
        fileName: "huge.jpg",
      }).valid,
      false
    );
    assert.equal(
      validateUploadFile({
        mimeType: "image/jpeg",
        sizeBytes: 250_000,
        fileName: "tomatoes.jpg",
      }).valid,
      true
    );
  });

  it("Generates and verifies HMAC-SHA256 signed private URLs", () => {
    const url = createSignedPrivateUrl("kyc/farmer-1.pdf", 300);
    const parsed = new URL(`http://localhost${url}`);
    const key = parsed.searchParams.get("key")!;
    const expires = Number(parsed.searchParams.get("expires"));
    const sig = parsed.searchParams.get("sig")!;
    assert.equal(verifySignedPrivateUrl(key, expires, sig), true);
    assert.equal(verifySignedPrivateUrl(key, expires, "tampered-sig"), false);
  });
});
