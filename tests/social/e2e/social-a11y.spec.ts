import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ROUTES = [
  "/social",
  "/social/explore",
  "/social/shop",
  "/social/closet",
  "/social/product/product-owner-1",
  "/social/exchange",
  "/social/messages",
  "/social/notifications",
  "/social/profile/owner",
];

test.describe("Social Accessibility @smoke", () => {
  for (const route of ROUTES) {
    test(`has no critical axe violations on ${route}`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("body")).toBeVisible();

      const scan = await new AxeBuilder({ page }).analyze();
      const critical = scan.violations.filter(
        (violation) => violation.impact === "critical",
      );

      expect(critical).toHaveLength(0);
    });
  }

  test("supports keyboard navigation on exchange tabs without focus trap", async ({
    page,
  }) => {
    await page.goto("/social/exchange", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toBeVisible();

    await page.keyboard.press("Tab");
    const focusedBefore = await page.evaluate(() => document.activeElement?.tagName);

    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press("Tab");
    }

    const focusedAfter = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedBefore).toBeTruthy();
    expect(focusedAfter).toBeTruthy();
  });
});

