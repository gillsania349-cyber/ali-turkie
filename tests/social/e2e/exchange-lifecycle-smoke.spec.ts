import { test, expect } from "@playwright/test";

const MOCK_SOCIAL_API_URL =
  process.env.SOCIAL_MOCK_API_URL ?? "http://127.0.0.1:4505";

test.describe("Exchange Lifecycle @smoke", () => {
  test.beforeEach(async ({ request }) => {
    await request.post(`${MOCK_SOCIAL_API_URL}/__test/reset`);
  });

  test("marketplace -> proposal accept -> transaction progress", async ({
    page,
  }) => {
    await page.goto("/social/exchange?tab=myexchanges", {
      waitUntil: "domcontentloaded",
    });

    await expect(page.locator("text=Swap my jacket")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Accept/i }).first(),
    ).toBeVisible();

    await page.getByRole("button", { name: /Accept/i }).first().click();
    await expect(
      page.locator('[class*="emerald"], [class*="success"]').filter({
        hasText: /accepted/i,
      }),
    ).toBeVisible();

    const exchangesTab = page.getByRole("button", { name: /My Exchanges/i });
    await expect(exchangesTab).toBeEnabled();
    await exchangesTab.click();
    await expect(
      page.getByRole("button", { name: /Mark shipped/i }).first(),
    ).toBeVisible();

    page.on("dialog", async (dialog) => {
      await dialog.accept("");
    });
    await page.getByRole("button", { name: /Mark shipped/i }).first().click();
    await expect(page.locator("text=Shipment updated.")).toBeVisible();

    await page
      .getByRole("button", { name: /Confirm delivered/i })
      .first()
      .click();
    await expect(page.locator("text=Delivery confirmed.")).toBeVisible();

    await expect(page.locator("text=Active lifecycle")).toBeVisible();
  });

  test("owner view includes manage actions and listing detail keeps proposals scoped", async ({
    page,
  }) => {
    await page.goto("/social/exchange?tab=swappable", {
      waitUntil: "domcontentloaded",
    });

    await expect(page.locator('a[href="/social/exchange/listing-1"]').first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Close/i })).toBeVisible();

    await page.goto("/social/exchange/listing-1", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { name: "Proposals" })).toBeVisible();
    await expect(page.locator("text=@trader")).toBeVisible();
  });
});
