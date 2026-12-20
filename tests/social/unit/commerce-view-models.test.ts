import { describe, expect, it } from "vitest";
import { toSocialCommerceCardVM } from "@/lib/social-media/commerce-view-models";
import type { SeedProduct } from "@/lib/social-media/server-loaders";

function buildSeedProduct(overrides: Partial<SeedProduct> = {}): SeedProduct {
  return {
    id: "product-1",
    type: "product",
    user: {
      id: "seller-1",
      username: "seller",
      displayName: "Seller",
      avatar: "",
      followers: 12,
      following: 3,
    },
    image: "",
    title: "Test Product",
    price: 99,
    category: "General",
    ...overrides,
  };
}

describe("toSocialCommerceCardVM", () => {
  it("normalizes condition, currency, and quantity fields", () => {
    const vm = toSocialCommerceCardVM(
      buildSeedProduct({
        condition: "like-new",
        currency: "usd",
        availableQuantity: 4.9,
      }),
    );

    expect(vm.condition).toBe("Like New");
    // "usd" in the row is legacy data, not a second currency.
    expect(vm.currency).toBe("TRY");
    expect(vm.availableQuantity).toBe(4);
  });

  it("falls back to defaults when optional fields are missing", () => {
    const vm = toSocialCommerceCardVM(
      buildSeedProduct({
        title: "",
        description: "",
        category: "",
        image: "",
        images: [],
        condition: "",
      }),
    );

    expect(vm.title).toBe("Untitled product");
    expect(vm.description).toBe("No description provided.");
    expect(vm.category).toBe("General");
    expect(vm.primaryImageUrl).toBeNull();
    expect(vm.condition).toBe("Good");
  });
});
