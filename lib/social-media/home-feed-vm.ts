import type { SeedFeedItem, SeedLiveSession } from '@/lib/social-media/server-loaders';
import type { SocialPageSeed } from '@/lib/social-media/types';

export type HomePostCardVM = Extract<SeedFeedItem, { type: 'post' }>;
export type HomeReelCardVM = Extract<SeedFeedItem, { type: 'reel' }>;
export type HomeProductCardVM = Extract<SeedFeedItem, { type: 'product' }>;
export type HomeFeedItemVM = HomePostCardVM | HomeReelCardVM | HomeProductCardVM;

export interface HomeFeedSeedVM {
  generatedAt: string;
  items: HomeFeedItemVM[];
  nextCursor: string | null;
  liveSessions: SeedLiveSession[];
  status: SocialPageSeed<unknown>['status'];
  message?: string;
  retryable?: boolean;
}

export function toHomeFeedSeedVM(
  seed: SocialPageSeed<{
    items: SeedFeedItem[];
    nextCursor: string | null;
    liveSessions: SeedLiveSession[];
  }>,
): HomeFeedSeedVM {
  return {
    generatedAt: seed.generatedAt,
    items: seed.data.items,
    nextCursor: seed.data.nextCursor,
    liveSessions: seed.data.liveSessions,
    status: seed.status,
    message: seed.message,
    retryable: seed.retryable,
  };
}
