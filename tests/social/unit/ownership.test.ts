import { describe, expect, it } from "vitest";
import { SOCIAL_OWNERSHIP_MAP } from "@/lib/social-media/ownership";

describe("social ownership map", () => {
  it("contains owner entries for critical social areas", () => {
    const areas = new Set(SOCIAL_OWNERSHIP_MAP.map((entry) => entry.area));
    expect(areas.has("home_explore")).toBe(true);
    expect(areas.has("commerce")).toBe(true);
    expect(areas.has("exchange")).toBe(true);
    expect(areas.has("messaging")).toBe(true);
    expect(areas.has("notifications")).toBe(true);
  });
});
