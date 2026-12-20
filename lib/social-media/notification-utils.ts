import type { SocialNotification } from "@/lib/social-media/types";

export function normalizeSocialNotificationType(
  type: string | null | undefined,
): SocialNotification["type"] {
  if (!type) return "message";
  if (
    type === "follow" ||
    type === "like" ||
    type === "comment" ||
    type === "swap" ||
    type === "message"
  ) {
    return type;
  }
  if (type.startsWith("swap_")) {
    return type as `swap_${string}`;
  }
  return "message";
}
