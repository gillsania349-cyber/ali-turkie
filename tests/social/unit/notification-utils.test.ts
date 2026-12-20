import { describe, expect, it } from "vitest";
import { normalizeSocialNotificationType } from "@/lib/social-media/notification-utils";

describe("normalizeSocialNotificationType", () => {
  it("keeps supported base notification types", () => {
    expect(normalizeSocialNotificationType("follow")).toBe("follow");
    expect(normalizeSocialNotificationType("like")).toBe("like");
    expect(normalizeSocialNotificationType("comment")).toBe("comment");
    expect(normalizeSocialNotificationType("swap")).toBe("swap");
    expect(normalizeSocialNotificationType("message")).toBe("message");
  });

  it("keeps swap lifecycle event family", () => {
    expect(normalizeSocialNotificationType("swap_dispute_opened")).toBe(
      "swap_dispute_opened",
    );
  });

  it("normalizes unknown values to message", () => {
    expect(normalizeSocialNotificationType("unknown_event")).toBe("message");
    expect(normalizeSocialNotificationType("")).toBe("message");
    expect(normalizeSocialNotificationType(null)).toBe("message");
  });
});
