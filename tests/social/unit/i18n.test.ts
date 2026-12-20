import { describe, expect, it } from "vitest";
import {
  formatSocialCurrency,
  formatSocialDate,
  resolveSocialLocale,
  tSocial,
} from "@/lib/social-media/i18n";

describe("social i18n foundation", () => {
  it("resolves supported locales and falls back to en", () => {
    expect(resolveSocialLocale("tr")).toBe("tr");
    expect(resolveSocialLocale("de")).toBe("de");
    expect(resolveSocialLocale("unsupported")).toBe("en");
  });

  it("returns translated social keys", () => {
    expect(tSocial("search.title", "en")).toBe("Search");
    expect(tSocial("search.title", "tr")).toBe("Ara");
  });

  it("formats date and currency safely", () => {
    expect(formatSocialDate("2026-01-01T10:00:00.000Z", "en")).toContain("2026");
    // Single-currency platform: a legacy "USD" row is money in Lira that was
    // mislabelled, so it must never render with a dollar sign.
    expect(formatSocialCurrency(120.5, "USD", "en")).not.toContain("$");
    expect(formatSocialCurrency(120.5, "USD", "en")).toContain("120.50");
    expect(formatSocialCurrency(120.5, "TRY", "tr")).toContain("₺");
  });
});
