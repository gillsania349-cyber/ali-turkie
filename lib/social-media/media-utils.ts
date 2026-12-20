import type { SocialMediaVM } from "@/lib/social/types";

function toSortOrder(value: unknown): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return Number.MAX_SAFE_INTEGER;
  return numeric;
}

function toCreatedAt(value: unknown): number {
  const raw = String(value ?? "").trim();
  if (!raw) return Number.MAX_SAFE_INTEGER;
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return Number.MAX_SAFE_INTEGER;
  return parsed;
}

export function resolvePrimaryMediaUrl(media: SocialMediaVM[] | null | undefined): string | null {
  if (!Array.isArray(media) || media.length === 0) return null;

  const sorted = [...media].sort((left, right) => {
    const leftPrimary = left.is_primary ? 1 : 0;
    const rightPrimary = right.is_primary ? 1 : 0;
    if (leftPrimary !== rightPrimary) return rightPrimary - leftPrimary;

    const leftOrder = toSortOrder(left.sort_order ?? left.display_order);
    const rightOrder = toSortOrder(right.sort_order ?? right.display_order);
    if (leftOrder !== rightOrder) return leftOrder - rightOrder;

    const leftCreatedAt = toCreatedAt(left.created_at);
    const rightCreatedAt = toCreatedAt(right.created_at);
    if (leftCreatedAt !== rightCreatedAt) return leftCreatedAt - rightCreatedAt;

    return String(left.id ?? "").localeCompare(String(right.id ?? ""));
  });

  for (const item of sorted) {
    const url = String(item.media_url ?? "").trim();
    if (url) return url;
  }

  return null;
}
