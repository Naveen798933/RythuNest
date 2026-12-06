export type FeatureFlagKey =
  | "RECOMMENDATIONS_ENABLED"
  | "GROUP_BUYING_ENABLED"
  | "PRE_HARVEST_ENABLED"
  | "LIVE_SMS_OTP"
  | "LIVE_PAYMENTS";

const DEFAULT_FLAGS: Record<FeatureFlagKey, boolean> = {
  RECOMMENDATIONS_ENABLED: true,
  GROUP_BUYING_ENABLED: true,
  PRE_HARVEST_ENABLED: false, // Disabled per Phase 2 policy
  LIVE_SMS_OTP: false, // Sandbox until DLT/SMS approved
  LIVE_PAYMENTS: false, // Sandbox until gateway approved
};

export function isFeatureEnabled(flag: FeatureFlagKey): boolean {
  const envOverride = process.env[`FF_${flag}`];
  if (envOverride === "true") return true;
  if (envOverride === "false") return false;
  return DEFAULT_FLAGS[flag];
}
