import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildLocalSocialFeatureFlags,
  isSocialFeatureEnabled,
  mergeSocialFeatureFlags,
} from "@/lib/social-media/feature-flags";
import type { SocialFeatureFlagsResponse } from "@/lib/social/types";

const ORIGINAL_PUBLIC_FLAGS = process.env.NEXT_PUBLIC_SOCIAL_FLAGS;
const ORIGINAL_PRIVATE_FLAGS = process.env.SOCIAL_FEATURE_FLAGS;

afterEach(() => {
  process.env.NEXT_PUBLIC_SOCIAL_FLAGS = ORIGINAL_PUBLIC_FLAGS;
  process.env.SOCIAL_FEATURE_FLAGS = ORIGINAL_PRIVATE_FLAGS;
  vi.restoreAllMocks();
});

describe("social feature flags", () => {
  it("builds local flags with env defaults", () => {
    process.env.NEXT_PUBLIC_SOCIAL_FLAGS = "social_exchange_managed_flow";
    const flags = buildLocalSocialFeatureFlags();
    expect(flags.flags.social_exchange_managed_flow.enabled).toBe(true);
    expect(flags.flags.social_messages_rich_share.enabled).toBe(false);
  });

  it("prefers remote service flags when provided", () => {
    process.env.NEXT_PUBLIC_SOCIAL_FLAGS = "";
    const remote: SocialFeatureFlagsResponse = {
      flags: {
        social_exchange_managed_flow: {
          key: "social_exchange_managed_flow",
          enabled: false,
          source: "service",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        social_reels_enhanced_overlay: {
          key: "social_reels_enhanced_overlay",
          enabled: true,
          source: "service",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        social_messages_rich_share: {
          key: "social_messages_rich_share",
          enabled: false,
          source: "service",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        social_observability_tracking: {
          key: "social_observability_tracking",
          enabled: true,
          source: "service",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      },
    };

    const merged = mergeSocialFeatureFlags(remote);
    expect(merged.flags.social_reels_enhanced_overlay.enabled).toBe(true);
    expect(isSocialFeatureEnabled(merged, "social_exchange_managed_flow")).toBe(
      false,
    );
  });
});

