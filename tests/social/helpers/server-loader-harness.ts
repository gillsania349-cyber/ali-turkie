import { vi } from "vitest";
import type { Mock } from "vitest";
import type { SocialPageSeed } from "@/lib/social-media/types";

export type SeedRenderState = "loading" | "data" | "empty" | "error";

export interface SeedRenderHarness<T> {
  isLoading: boolean;
  seed: SocialPageSeed<T>;
}

export function createSeedHarness<T>(
  state: SeedRenderState,
  data: T,
  options?: { message?: string; retryable?: boolean },
): SeedRenderHarness<T> {
  if (state === "loading") {
    return {
      isLoading: true,
      seed: {
        generatedAt: "1970-01-01T00:00:00.000Z",
        data,
        status: "ok",
      },
    };
  }

  const status: SocialPageSeed<T>["status"] =
    state === "error" ? "error" : state === "empty" ? "empty" : "ok";

  return {
    isLoading: false,
    seed: {
      generatedAt: "1970-01-01T00:00:00.000Z",
      data,
      status,
      message: options?.message,
      retryable: options?.retryable,
    },
  };
}

export function mockServerLoader<TArgs extends unknown[], TResult>(
  implementation: (...args: TArgs) => Promise<TResult>,
): Mock<(...args: TArgs) => Promise<TResult>> {
  return vi.fn(implementation);
}

export function mockResolvedServerLoader<TResult>(
  value: TResult,
): Mock<() => Promise<TResult>> {
  return vi.fn(async () => value);
}

export function mockRejectedServerLoader(
  error: unknown = new Error("Loader failed"),
): Mock<() => Promise<never>> {
  return vi.fn(async () => Promise.reject(error));
}
