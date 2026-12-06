const REDACT_KEYS = new Set([
  "password",
  "passwordHash",
  "token",
  "jwt",
  "secret",
  "upiId",
  "bankAccountLast4",
  "verificationDocUrl",
]);

export function redactSensitive(obj: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (REDACT_KEYS.has(k)) {
      clean[k] = "[REDACTED]";
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      clean[k] = redactSensitive(v as Record<string, unknown>);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export function logEvent(
  level: "INFO" | "WARN" | "ERROR",
  event: string,
  meta: Record<string, unknown> = {}
) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...redactSensitive(meta),
  };
  if (level === "ERROR") console.error(JSON.stringify(entry));
  else console.log(JSON.stringify(entry));
}
