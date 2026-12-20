import type {
  SocialFeatureFlagKey,
  SocialFeatureFlagState,
  SocialFeatureFlagsResponse,
} from "@/lib/social/types";

export const SOCIAL_FEATURE_FLAG_KEYS: SocialFeatureFlagKey[] = [
  "social_exchange_managed_flow",
  "social_reels_enhanced_overlay",
  "social_messages_rich_share",
  "social_observability_tracking",
];

const DEFAULT_SOURCE = "default" as const;

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeEnvValue(value: string | undefined): Set<string> {
  const raw = String(value ?? "").trim();
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean),
  );
}

function readEnvFlags(): Set<string> {
  const publicFlags = normalizeEnvValue(process.env.NEXT_PUBLIC_SOCIAL_FLAGS);
  const privateFlags = normalizeEnvValue(process.env.SOCIAL_FEATURE_FLAGS);
  return new Set([...publicFlags, ...privateFlags]);
}

function defaultState(key: SocialFeatureFlagKey): SocialFeatureFlagState {
  return {
    key,
    enabled: false,
    source: DEFAULT_SOURCE,
    updatedAt: nowIso(),
  };
}

export function buildLocalSocialFeatureFlags(): SocialFeatureFlagsResponse {
  const enabledByEnv = readEnvFlags();
  const flags = {} as Record<SocialFeatureFlagKey, SocialFeatureFlagState>;

  for (const key of SOCIAL_FEATURE_FLAG_KEYS) {
    flags[key] = {
      key,
      enabled: enabledByEnv.has(key),
      source: enabledByEnv.has(key) ? "env" : DEFAULT_SOURCE,
      updatedAt: nowIso(),
    };
  }

  return { flags };
}

export function mergeSocialFeatureFlags(
  remote: SocialFeatureFlagsResponse | null | undefined,
): SocialFeatureFlagsResponse {
  const local = buildLocalSocialFeatureFlags();
  if (!remote?.flags) return local;

  const merged = {} as Record<SocialFeatureFlagKey, SocialFeatureFlagState>;
  for (const key of SOCIAL_FEATURE_FLAG_KEYS) {
    const candidate = remote.flags[key];
    merged[key] = candidate
      ? {
          key,
          enabled: Boolean(candidate.enabled),
          source: candidate.source ?? "service",
          updatedAt: candidate.updatedAt || nowIso(),
        }
      : local.flags[key] ?? defaultState(key);
  }

  return { flags: merged };
}

export function isSocialFeatureEnabled(
  flags: SocialFeatureFlagsResponse | null | undefined,
  key: SocialFeatureFlagKey,
): boolean {
  const merged = mergeSocialFeatureFlags(flags);
  return Boolean(merged.flags[key]?.enabled);
}

