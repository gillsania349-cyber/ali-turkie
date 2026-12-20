import type { SocialOwnershipEntry } from "@/lib/social/types";

export const SOCIAL_OWNERSHIP_MAP: SocialOwnershipEntry[] = [
  {
    area: "home_explore",
    component: "app/social/_components/HomeServer.tsx",
    ownerTeam: "social-feed",
    onCallGroup: "social-feed-oncall",
  },
  {
    area: "commerce",
    component: "app/social/shop/_components/ShopServer.tsx",
    ownerTeam: "social-commerce",
    onCallGroup: "social-commerce-oncall",
  },
  {
    area: "exchange",
    component: "app/social/exchange/_components/ExchangeServer.tsx",
    ownerTeam: "social-exchange",
    onCallGroup: "social-exchange-oncall",
  },
  {
    area: "messaging",
    component: "app/social/messages/MessagesClient.tsx",
    ownerTeam: "social-messaging",
    onCallGroup: "social-messaging-oncall",
  },
  {
    area: "notifications",
    component: "app/social/notifications/_components/NotificationsServer.tsx",
    ownerTeam: "social-platform",
    onCallGroup: "social-platform-oncall",
  },
];
