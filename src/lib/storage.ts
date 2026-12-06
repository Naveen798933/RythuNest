import { createHmac } from "node:crypto";

export const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateUploadFile(params: {
  mimeType: string;
  sizeBytes: number;
  fileName: string;
}): { valid: boolean; reason?: string } {
  const lower = params.fileName.toLowerCase();
  if (
    lower.endsWith(".exe") ||
    lower.endsWith(".sh") ||
    lower.endsWith(".js") ||
    lower.endsWith(".php")
  ) {
    return { valid: false, reason: "Executable files are strictly prohibited." };
  }
  if (!ALLOWED_MIME_TYPES.has(params.mimeType)) {
    return {
      valid: false,
      reason: "Unsupported file type. Allowed: JPEG, PNG, WebP, PDF.",
    };
  }
  if (params.sizeBytes <= 0 || params.sizeBytes > MAX_FILE_SIZE_BYTES) {
    return { valid: false, reason: "File size must be between 1 byte and 5 MB." };
  }
  return { valid: true };
}

export function createSignedPrivateUrl(
  objectKey: string,
  expiresInSeconds = 300
): string {
  const secret =
    process.env.JWT_SECRET || "rythunest-local-dev-only-secret-do-not-use-in-prod";
  const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const sig = createHmac("sha256", secret)
    .update(`${objectKey}:${expiresAt}`)
    .digest("hex");
  return `/api/storage/private?key=${encodeURIComponent(
    objectKey
  )}&expires=${expiresAt}&sig=${sig}`;
}

export function verifySignedPrivateUrl(
  objectKey: string,
  expiresAt: number,
  signature: string
): boolean {
  if (Math.floor(Date.now() / 1000) > expiresAt) return false;
  const secret =
    process.env.JWT_SECRET || "rythunest-local-dev-only-secret-do-not-use-in-prod";
  const expected = createHmac("sha256", secret)
    .update(`${objectKey}:${expiresAt}`)
    .digest("hex");
  return expected === signature;
}
