import { describe, expect, it } from "vitest";
import {
  mapExploreFeedResponseToTiles,
  toExploreTileRenderableItems,
} from "@/lib/social-media/home-explore-view-models";
import type { SeedExploreItem } from "@/lib/social-media/server-loaders";
import type { SocialExploreFeedResponse } from "@/lib/social/types";

const SAFE_TIMESTAMP_ISO = "1970-01-01T00:00:00.000Z";
const PRODUCT_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200";

describe("home/explore view-model mapping", () => {
  it("maps invalid timestamps to deterministic safe iso value", () => {
    const response: SocialExploreFeedResponse = {
      tab: "all",
      items: [
        {
          content_type: "post",
          content_id: "post-1",
          post: {
            id: "post-1",
            caption: "Hello",
            created_at: "invalid-date",
            user_id: "user-1",
            username: "seller",
            social_post_media: [],
          },
        },
      ],
      nextCursor: null,
    };

    const tiles = mapExploreFeedResponseToTiles(response);
    expect(tiles).toHaveLength(1);
    expect(tiles[0]?.timestampIso).toBe(SAFE_TIMESTAMP_ISO);
  });

  it("uses fallback product preview image when media is missing", () => {
    const seedItems: SeedExploreItem[] = [
      {
        contentType: "product",
        id: "product-1",
        type: "product",
        user: {
          id: "seller-1",
          username: "seller",
          displayName: "Seller",
          avatar: "",
          followers: 0,
          following: 0,
        },
        image: "",
        title: "Test Product",
        price: 20,
        category: "General",
      },
    ];

    const tiles = toExploreTileRenderableItems(seedItems);
    expect(tiles).toHaveLength(1);
    expect(tiles[0]?.previewImageUrl).toBe(PRODUCT_FALLBACK_IMAGE);
  });
});
