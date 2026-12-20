export type SocialReleaseChannel = "dev" | "staging" | "production";

export interface SocialRolloutState {
  channel: SocialReleaseChannel;
  percentage: number;
  killSwitches: {
    exchange: boolean;
    reels: boolean;
    messages: boolean;
  };
}

export interface SocialOperationalSLO {
  routeErrorRateMax: number;
  apiFailureRateMax: number;
  exchangeActionFailureRateMax: number;
  p95LatencyMsMax: number;
}

const DEFAULT_SLO: SocialOperationalSLO = {
  routeErrorRateMax: 0.01,
  apiFailureRateMax: 0.02,
  exchangeActionFailureRateMax: 0.03,
  p95LatencyMsMax: 1200,
};

function normalizeChannel(value: string | undefined): SocialReleaseChannel {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (normalized === "production") return "production";
  if (normalized === "staging") return "staging";
  return "dev";
}

function parsePercentage(value: string | undefined): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 100;
  return Math.max(0, Math.min(100, Math.floor(parsed)));
}

function parseBoolean(value: string | undefined): boolean {
  const normalized = String(value ?? "").trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes";
}

export function resolveSocialRolloutState(): SocialRolloutState {
  return {
    channel: normalizeChannel(process.env.NEXT_PUBLIC_SOCIAL_RELEASE_CHANNEL),
    percentage: parsePercentage(process.env.NEXT_PUBLIC_SOCIAL_ROLLOUT_PERCENTAGE),
    killSwitches: {
      exchange: parseBoolean(process.env.NEXT_PUBLIC_SOCIAL_KILL_EXCHANGE),
      reels: parseBoolean(process.env.NEXT_PUBLIC_SOCIAL_KILL_REELS),
      messages: parseBoolean(process.env.NEXT_PUBLIC_SOCIAL_KILL_MESSAGES),
    },
  };
}

export function resolveSocialOperationalSLO(): SocialOperationalSLO {
  return {
    routeErrorRateMax:
      Number(process.env.NEXT_PUBLIC_SOCIAL_SLO_ROUTE_ERROR_RATE) ||
      DEFAULT_SLO.routeErrorRateMax,
    apiFailureRateMax:
      Number(process.env.NEXT_PUBLIC_SOCIAL_SLO_API_FAILURE_RATE) ||
      DEFAULT_SLO.apiFailureRateMax,
    exchangeActionFailureRateMax:
      Number(process.env.NEXT_PUBLIC_SOCIAL_SLO_EXCHANGE_FAILURE_RATE) ||
      DEFAULT_SLO.exchangeActionFailureRateMax,
    p95LatencyMsMax:
      Number(process.env.NEXT_PUBLIC_SOCIAL_SLO_P95_LATENCY_MS) ||
      DEFAULT_SLO.p95LatencyMsMax,
  };
}

