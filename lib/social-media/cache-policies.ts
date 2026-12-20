import type { SocialCachePolicy } from "@/lib/social/types";

export const SOCIAL_CACHE_POLICIES: SocialCachePolicy[] = [
  {
    key: "social.feed",
    ttlMs: 30_000,
    strategy: "stale-while-revalidate",
    tags: ["social", "feed"],
  },
  {
    key: "social.explore",
    ttlMs: 30_000,
    strategy: "stale-while-revalidate",
    tags: ["social", "explore"],
  },
  {
    key: "social.shop.search",
    ttlMs: 20_000,
    strategy: "network-first",
    tags: ["social", "shop"],
  },
  {
    key: "social.closet.search",
    ttlMs: 20_000,
    strategy: "network-first",
    tags: ["social", "closet"],
  },
  {
    key: "social.exchange.marketplace",
    ttlMs: 15_000,
    strategy: "network-first",
    tags: ["social", "exchange"],
  },
];

export function resolveSocialCachePolicy(key: string): SocialCachePolicy | null {
  const normalized = String(key ?? "").trim().toLowerCase();
  if (!normalized) return null;
  return (
    SOCIAL_CACHE_POLICIES.find((policy) => policy.key.toLowerCase() === normalized) ??
    null
  );
}
