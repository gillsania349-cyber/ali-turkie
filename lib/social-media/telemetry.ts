import { tokenStorage } from "@/lib/auth";
import type {
  SocialAnalyticsEvent,
  SocialTelemetryBatch,
} from "@/lib/social/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const MAX_BUFFER = 200;
const FLUSH_INTERVAL_MS = 1200;

let eventBuffer: SocialAnalyticsEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let inFlight = false;

function nowIso(): string {
  return new Date().toISOString();
}

function trimText(value: unknown): string {
  return String(value ?? "").trim();
}

export function createSocialCorrelationId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `soc-${ts}-${rand}`;
}

function normalizeEvent(input: SocialAnalyticsEvent): SocialAnalyticsEvent {
  return {
    name: trimText(input.name) || "social.unknown",
    route: trimText(input.route) || null,
    action: trimText(input.action) || null,
    status: input.status ?? null,
    correlationId: trimText(input.correlationId) || null,
    retryable: typeof input.retryable === "boolean" ? input.retryable : null,
    metadata:
      input.metadata && typeof input.metadata === "object"
        ? input.metadata
        : null,
    occurredAt: trimText(input.occurredAt) || nowIso(),
  };
}

async function postTelemetry(batch: SocialTelemetryBatch): Promise<void> {
  const accessToken = tokenStorage.getAccessToken();
  await fetch(`${API_BASE_URL}/social/analytics/events`, {
    method: "POST",
    keepalive: true,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(batch),
  });
}

export async function flushSocialTelemetry(): Promise<void> {
  if (inFlight) return;
  if (!eventBuffer.length) return;

  inFlight = true;
  const batchEvents = eventBuffer.slice(0, MAX_BUFFER);
  eventBuffer = eventBuffer.slice(batchEvents.length);

  try {
    await postTelemetry({ events: batchEvents });
  } catch {
    eventBuffer = [...batchEvents, ...eventBuffer].slice(0, MAX_BUFFER);
  } finally {
    inFlight = false;
  }
}

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(async () => {
    flushTimer = null;
    await flushSocialTelemetry();
  }, FLUSH_INTERVAL_MS);
}

export function trackSocialEvent(event: SocialAnalyticsEvent): void {
  const normalized = normalizeEvent(event);
  eventBuffer.push(normalized);
  if (eventBuffer.length > MAX_BUFFER) {
    eventBuffer = eventBuffer.slice(eventBuffer.length - MAX_BUFFER);
  }
  scheduleFlush();
}

export function getSocialTelemetryBufferedCount(): number {
  return eventBuffer.length;
}

export function resetSocialTelemetryForTests(): void {
  eventBuffer = [];
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  inFlight = false;
}

