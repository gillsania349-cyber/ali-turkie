import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSocialCorrelationId,
  flushSocialTelemetry,
  getSocialTelemetryBufferedCount,
  resetSocialTelemetryForTests,
  trackSocialEvent,
} from "@/lib/social-media/telemetry";

describe("social telemetry", () => {
  beforeEach(() => {
    resetSocialTelemetryForTests();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    resetSocialTelemetryForTests();
  });

  it("creates non-empty correlation ids", () => {
    const id = createSocialCorrelationId();
    expect(id.startsWith("soc-")).toBe(true);
    expect(id.length).toBeGreaterThan(10);
  });

  it("buffers and flushes events through analytics endpoint", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ accepted: 1, dropped: 0 }), { status: 200 }));

    trackSocialEvent({
      name: "social.exchange.proposal_created",
      route: "/social/exchange",
      action: "user_action",
      status: "ok",
      metadata: { listingId: "listing-1" },
    });

    expect(getSocialTelemetryBufferedCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(1300);
    await flushSocialTelemetry();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(getSocialTelemetryBufferedCount()).toBe(0);
  });

  it("redacts missing name to a safe fallback", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ accepted: 1, dropped: 0 }), { status: 200 }));

    trackSocialEvent({
      // @ts-expect-error intentional malformed input
      name: "",
      metadata: { email: "hidden@example.com" },
    });

    await vi.advanceTimersByTimeAsync(1300);
    await flushSocialTelemetry();

    const body = String(fetchSpy.mock.calls[0]?.[1]?.body ?? "");
    expect(body).toContain("social.unknown");
  });
});

