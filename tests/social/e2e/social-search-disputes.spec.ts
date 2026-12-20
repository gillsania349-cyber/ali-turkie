import { expect, test } from "@playwright/test";

const API_BASE = "http://127.0.0.1:4505";

test.describe("Social Search + Disputes @smoke", () => {
  test.beforeEach(async ({ request }) => {
    await request.post(`${API_BASE}/__test/reset`);
  });

  test("global search route renders and handles grouped results", async ({ page }) => {
    await page.goto("/social/search?q=jacket&scope=all", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { name: "Search", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Users", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Products", exact: true })).toBeVisible();
    await expect(page.locator("text=Runtime Error")).toHaveCount(0);
  });

  test("dispute queue and detail routes render without crashing", async ({
    page,
    request,
  }) => {
    await request.patch(`${API_BASE}/social/exchange/proposals/proposal-1`, {
      data: { action: "accept" },
    });
    const disputeResponse = await request.post(
      `${API_BASE}/social/exchange/transactions/transaction-1/disputes`,
      {
        data: { reason: "Item mismatch", details: "Wrong condition." },
      },
    );
    const disputePayload = await disputeResponse.json();
    const disputeId = String(disputePayload?.disputes?.[0]?.id ?? "").trim();
    expect(disputeId.length).toBeGreaterThan(0);

    await page.goto("/social/exchange/disputes", { waitUntil: "domcontentloaded" });
    await expect(page.locator("text=Exchange dispute queue")).toBeVisible();
    await expect(page.locator("text=Runtime Error")).toHaveCount(0);

    await page.goto(`/social/exchange/disputes/${encodeURIComponent(disputeId)}`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("text=Dispute detail")).toBeVisible();
    await expect(page.locator("text=Runtime Error")).toHaveCount(0);
  });
});
