import { expect, test } from "@playwright/test";

const ROUTES = [
  "/social",
  "/social/explore",
  "/social/shop",
  "/social/closet",
  "/social/product/product-owner-1",
  "/social/exchange",
  "/social/messages",
  "/social/profile/owner",
];

const VIEWPORTS = [
  { name: "mobile", width: 360, height: 800 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 800 },
  { name: "wide", width: 1440, height: 900 },
];

test.describe("Social Visual Parity @smoke", () => {
  test("captures parity baselines and validates layout constraints", async ({
    page,
  }, testInfo) => {
    test.setTimeout(240_000);

    for (const viewport of VIEWPORTS) {
      for (const route of ROUTES) {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await expect(page.locator("body")).toBeVisible();
        await page.waitForTimeout(350);

        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth > 1,
        );
        expect(hasOverflow).toBe(false);

        const screenshot = await page.screenshot({ fullPage: true });
        expect(screenshot.byteLength).toBeGreaterThan(10_000);

        await testInfo.attach(
          `visual-${viewport.name}-${route.replace(/[^\w]/g, "_")}.png`,
          {
            body: screenshot,
            contentType: "image/png",
          },
        );
      }
    }
  });

  test("keeps serif typography constrained to allowed selectors", async ({
    page,
  }) => {
    await page.goto("/social", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toBeVisible();

    const invalidSerifUse = await page.evaluate(() => {
      const allowed = [
        ".social-serif",
        ".social-type-display",
        ".social-type-section",
        ".social-type-price",
        ".social-price-meta-value",
      ];

      const isAllowed = (el: Element) =>
        allowed.some((selector) => el.closest(selector));

      const all = Array.from(document.querySelectorAll("*"));
      return all.some((el) => {
        const style = window.getComputedStyle(el);
        const family = String(style.fontFamily || "").toLowerCase();
        const isCormorant = family.includes("cormorant");
        return isCormorant && !isAllowed(el);
      });
    });

    expect(invalidSerifUse).toBe(false);
  });
});
