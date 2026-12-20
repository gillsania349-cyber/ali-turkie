import { afterEach, describe, expect, it } from "vitest";
import {
  resolveSocialOperationalSLO,
  resolveSocialRolloutState,
} from "@/lib/social-media/release-readiness";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("social release readiness contracts", () => {
  it("resolves rollout state from environment", () => {
    process.env.NEXT_PUBLIC_SOCIAL_RELEASE_CHANNEL = "staging";
    process.env.NEXT_PUBLIC_SOCIAL_ROLLOUT_PERCENTAGE = "25";
    process.env.NEXT_PUBLIC_SOCIAL_KILL_EXCHANGE = "true";

    const state = resolveSocialRolloutState();
    expect(state.channel).toBe("staging");
    expect(state.percentage).toBe(25);
    expect(state.killSwitches.exchange).toBe(true);
  });

  it("falls back to default SLO values", () => {
    delete process.env.NEXT_PUBLIC_SOCIAL_SLO_ROUTE_ERROR_RATE;
    delete process.env.NEXT_PUBLIC_SOCIAL_SLO_API_FAILURE_RATE;
    delete process.env.NEXT_PUBLIC_SOCIAL_SLO_EXCHANGE_FAILURE_RATE;
    delete process.env.NEXT_PUBLIC_SOCIAL_SLO_P95_LATENCY_MS;

    const slo = resolveSocialOperationalSLO();
    expect(slo.routeErrorRateMax).toBe(0.01);
    expect(slo.p95LatencyMsMax).toBe(1200);
  });
});

