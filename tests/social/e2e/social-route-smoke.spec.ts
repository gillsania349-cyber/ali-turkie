import { test, expect } from "@playwright/test";
import { runResponsiveMatrix } from "../helpers/responsive-matrix";

const REQUIRED_ROUTES = [
  "/social",
  "/social/cart",
  "/social/checkout",
  "/social/create",
  "/social/explore",
  "/social/shop",
  "/social/closet",
  "/social/product/product-owner-1",
  "/social/products",
  "/social/products/new",
  "/social/products/import-retail",
  "/social/exchange",
  "/social/exchange/listing-1",
  "/social/exchange/disputes",
  "/social/exchange/disputes/dispute-mock",
  "/social/messages",
  "/social/notifications",
  "/social/posts/create",
  "/social/reels",
  "/social/reels/create",
  "/social/status/create",
  "/social/profile/owner",
  "/social/profile/me",
  "/social/profile/edit",
  "/social/search",
];

async function assertRouteLoadsWithoutCrash(
  page: import("@playwright/test").Page,
  route: string,
) {
  const runtimeErrors = [];
  page.on("pageerror", (error) => {
    runtimeErrors.push(error.message);
  });

  const response = await page.goto(route, { waitUntil: "domcontentloaded" });
  await expect(page.locator("body")).toBeVisible();
  await expect(
    page.locator("text=Runtime Error, text=Application error"),
  ).toHaveCount(0);

  expect(runtimeErrors).toHaveLength(0);
  expect(response?.status() ?? 0).toBeLessThan(500);
}

test.describe("Social Route Smoke @smoke", () => {
  for (const route of REQUIRED_ROUTES) {
    test(`loads ${route} without server-runtime crash`, async ({ page }) => {
      await assertRouteLoadsWithoutCrash(page, route);
    });
  }

  test("responsive matrix avoids horizontal overflow on key social routes", async ({
    page,
  }) => {
    test.setTimeout(180_000);

    const routes = ["/social", "/social/explore", "/social/shop", "/social/exchange"];

    for (const route of routes) {
      await runResponsiveMatrix(page, async () => {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await expect(page.locator("body")).toBeVisible();
        const hasOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth - window.innerWidth >
            1,
        );
        expect(hasOverflow).toBe(false);
      });
    }
  });

  test("loader-backed routes render fallback UI when upstream returns 500", async ({
    page,
  }) => {
    const failingRoutes = [
      "/social/explore?q=__fail__",
      "/social/shop?q=__fail__",
      "/social/closet?q=__fail__",
      "/social/profile/__fail__",
      "/social/product/__fail__",
    ];

    for (const route of failingRoutes) {
      await assertRouteLoadsWithoutCrash(page, route);
    }
  });
});
