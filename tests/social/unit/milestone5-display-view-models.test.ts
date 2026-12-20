import { describe, expect, it } from "vitest";
import {
  formatRelativeTime,
  mapNotificationDisplay,
  mapWorkspaceProduct,
} from "@/lib/social-media/milestone5-display-view-models";
import type { SocialListingVM, SocialNotificationVM } from "@/lib/social/types";

const MEDIA_FALLBACK =
  "https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200";

describe("milestone5 display mapping", () => {
  it("normalizes unknown notification types to message", () => {
    const notification: SocialNotificationVM = {
      id: "notif-1",
      type: "unexpected_type",
      title: "Title",
      body: "Body",
      metadata: {},
      is_read: false,
      created_at: "invalid-date",
    };

    const vm = mapNotificationDisplay(notification);
    expect(vm.type).toBe("message");
    expect(vm.timestampLabel).toBe("now");
  });

  it("maps workspace product with media fallback when image is missing", () => {
    const listing: SocialListingVM = {
      id: "product-1",
      title: "Product",
      listing_type: "shop",
      social_product_media: [],
    };

    const vm = mapWorkspaceProduct(listing);
    expect(vm.imageUrl).toBe(MEDIA_FALLBACK);
    expect(vm.brand).toBe("No brand");
    expect(vm.category).toBe("General");
  });

  it("returns deterministic relative fallback for invalid timestamps", () => {
    expect(formatRelativeTime("invalid-date")).toBe("now");
    expect(formatRelativeTime(undefined)).toBe("now");
  });
});
