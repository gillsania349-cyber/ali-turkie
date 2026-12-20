import { describe, expect, it } from "vitest";
import {
  SOCIAL_CACHE_POLICIES,
  resolveSocialCachePolicy,
} from "@/lib/social-media/cache-policies";

describe("social cache policy contracts", () => {
  it("defines policy entries with positive TTL", () => {
    expect(SOCIAL_CACHE_POLICIES.length).toBeGreaterThan(0);
    for (const policy of SOCIAL_CACHE_POLICIES) {
      expect(policy.key.length).toBeGreaterThan(0);
      expect(policy.ttlMs).toBeGreaterThan(0);
    }
  });

  it("resolves known cache keys", () => {
    expect(resolveSocialCachePolicy("social.feed")?.strategy).toBe(
      "stale-while-revalidate",
    );
    expect(resolveSocialCachePolicy("unknown.key")).toBeNull();
  });
});
