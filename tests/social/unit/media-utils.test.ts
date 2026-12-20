import { describe, expect, it } from "vitest";
import { resolvePrimaryMediaUrl } from "@/lib/social-media/media-utils";
import type { SocialMediaVM } from "@/lib/social/types";

describe("resolvePrimaryMediaUrl", () => {
  it("uses primary media first, then sort_order, then created_at", () => {
    const media: SocialMediaVM[] = [
      {
        id: "m3",
        media_url: "https://cdn.example.com/third.jpg",
        is_primary: false,
        sort_order: 2,
        created_at: "2026-01-03T00:00:00.000Z",
      },
      {
        id: "m1",
        media_url: "https://cdn.example.com/primary.jpg",
        is_primary: true,
        sort_order: 10,
        created_at: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "m2",
        media_url: "https://cdn.example.com/second.jpg",
        is_primary: false,
        sort_order: 1,
        created_at: "2026-01-02T00:00:00.000Z",
      },
    ];

    expect(resolvePrimaryMediaUrl(media)).toBe(
      "https://cdn.example.com/primary.jpg",
    );
  });

  it("returns null when no valid media url exists", () => {
    const media: SocialMediaVM[] = [
      { id: "x1", media_url: "   " },
      { id: "x2", media_url: "" },
    ];

    expect(resolvePrimaryMediaUrl(media)).toBeNull();
  });
});
