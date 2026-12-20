'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { socialClientApi } from '@/lib/social/client-api';
import { resolveSocialAvatar } from '@/lib/social/avatar';
import type { SocialStatusUserVM, SocialStatusViewerVM } from '@/lib/social/types';
import { StoryViewer } from './StoryViewer';
import { useSocialUi } from '@/lib/social-media/useSocialUi';

interface StoryUser {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  isVerified?: boolean;
}

interface StoryItem {
  id: string;
  user: StoryUser;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  thumbnailUrl?: string | null;
  caption?: string | null;
  timestamp: Date;
  duration: number;
  viewsCount: number;
  isViewed: boolean;
}

function toDate(value?: string): Date {
  if (!value) return new Date();
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return new Date();
  return parsed;
}

function mapStatusStories(users: SocialStatusUserVM[]): StoryItem[] {
  const mapped: StoryItem[] = [];

  for (const user of users) {
    const username = user.username ?? 'user';
    const userId = user.user_id;
    const avatar = resolveSocialAvatar(user.avatar_url);

    for (const status of user.statuses ?? []) {
      const mediaUrl = String(status.media_url ?? '').trim();
      if (!mediaUrl) continue;
      const mediaType: 'image' | 'video' =
        status.media_type === 'video' ? 'video' : 'image';

      mapped.push({
        id: status.id,
        user: {
          id: userId,
          username,
          displayName: user.display_name ?? username,
          avatar,
          isVerified: false,
        },
        mediaUrl,
        mediaType,
        thumbnailUrl: status.thumbnail_url ?? null,
        caption: status.caption ?? null,
        timestamp: toDate(status.created_at),
        duration:
          Number(status.duration_seconds ?? 0) > 0
            ? Number(status.duration_seconds)
            : mediaType === 'video'
              ? 8
              : 5,
        viewsCount: Number(status.views_count ?? 0),
        isViewed: Boolean(status.is_viewed),
      });
    }
  }

  return mapped;
}

export function StoriesBar() {
  const [storyViewerOpen, setStoryViewerOpen] = useState(false);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState(0);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUsername, setCurrentUsername] = useState<string>('you');
  const [currentAvatar, setCurrentAvatar] = useState<string>(
    resolveSocialAvatar(null),
  );
  const [statusViewersById, setStatusViewersById] = useState<
    Record<string, SocialStatusViewerVM[]>
  >({});
  const [statusViewersLoadingById, setStatusViewersLoadingById] = useState<
    Record<string, boolean>
  >({});
  const [viewedStatusIds, setViewedStatusIds] = useState<Set<string>>(
    () => new Set(),
  );
  const { viewedStories, markStoryViewed } = useSocialUi();

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [groups, myProfile] = await Promise.all([
          socialClientApi.getStatuses(),
          socialClientApi.getMyProfile().catch(() => null),
        ]);
        if (!active) return;
        const mapped = mapStatusStories((groups as SocialStatusUserVM[]) ?? []);
        setStories(mapped);
        const profile = (myProfile as any)?.profile ?? null;
        const username = String(profile?.username ?? '').trim();
        const avatarUrl = String(profile?.avatar_url ?? '').trim();
        setCurrentUserId(profile?.user_id ?? null);
        setCurrentUsername(username || 'you');
        setCurrentAvatar(resolveSocialAvatar(avatarUrl || null));
      } catch {
        if (active) setStories([]);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const storyItems = useMemo(() => stories, [stories]);

  const storyUsers = useMemo(() => {
    const byUser = new Map<
      string,
      {
        user: StoryUser;
        startIndex: number;
        allViewed: boolean;
      }
    >();

    storyItems.forEach((story, index) => {
      const alreadyViewed =
        story.isViewed || viewedStatusIds.has(story.id) || viewedStories.has(story.user.id);
      const existing = byUser.get(story.user.id);
      if (!existing) {
        byUser.set(story.user.id, {
          user: story.user,
          startIndex: index,
          allViewed: alreadyViewed,
        });
        return;
      }
      existing.allViewed = existing.allViewed && alreadyViewed;
    });

    return Array.from(byUser.values());
  }, [storyItems, viewedStatusIds, viewedStories]);

  const handleStoryClick = (startIndex: number, userId: string) => {
    setSelectedStoryIndex(startIndex);
    markStoryViewed(userId);
    setStoryViewerOpen(true);
  };

  const loadStatusViewers = async (statusId: string) => {
    if (!statusId) return;
    if (statusViewersById[statusId]) return;
    if (statusViewersLoadingById[statusId]) return;
    setStatusViewersLoadingById((previous) => ({
      ...previous,
      [statusId]: true,
    }));
    try {
      const viewers = (await socialClientApi.getStatusViewers(
        statusId,
      )) as SocialStatusViewerVM[];
      setStatusViewersById((previous) => ({
        ...previous,
        [statusId]: viewers ?? [],
      }));
    } catch {
      setStatusViewersById((previous) => ({
        ...previous,
        [statusId]: [],
      }));
    } finally {
      setStatusViewersLoadingById((previous) => ({
        ...previous,
        [statusId]: false,
      }));
    }
  };

  const handleStoryViewed = (story: { id: string; user: { id: string } }) => {
    setViewedStatusIds((previous) => {
      if (previous.has(story.id)) return previous;
      const next = new Set(previous);
      next.add(story.id);
      return next;
    });

    void socialClientApi.markStatusesViewed({ statusIds: [story.id] }).catch(() => {
      // Fail silently; status ring still updates optimistically.
    });

    if (currentUserId && story.user.id === currentUserId) {
      void loadStatusViewers(story.id);
    }
  };

  return (
    <>
      <div className="w-full overflow-x-auto bg-white scrollbar-hide">
        <div className="mx-auto flex max-w-[470px] gap-4 px-4 py-3">
          <Link
            href="/social/create?tab=status"
            className="group flex flex-shrink-0 flex-col items-center gap-1"
          >
            <div className="relative h-16 w-16 rounded-full bg-gradient-to-tr from-gray-800 via-gray-600 to-gray-400 p-0.5 transition-transform group-active:scale-95">
              <div className="h-full w-full overflow-hidden rounded-full border-2 border-white">
                <img
                  src={currentAvatar}
                  alt={currentUsername}
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-black text-white">
                <Plus size={12} />
              </span>
            </div>
            <span className="max-w-[64px] truncate text-xs text-gray-700">Add</span>
          </Link>

          {storyUsers.map((storyUser) => {
            const isViewed = storyUser.allViewed;

            return (
              <button
                key={storyUser.user.id}
                onClick={() =>
                  handleStoryClick(storyUser.startIndex, storyUser.user.id)
                }
                className="flex flex-shrink-0 flex-col items-center gap-1"
              >
                <div
                  className={`h-16 w-16 rounded-full p-0.5 transition-transform active:scale-95 ${
                    isViewed
                      ? 'bg-gray-300'
                      : 'bg-gradient-to-tr from-gray-800 via-gray-600 to-gray-400'
                  }`}
                >
                  <div className="h-full w-full overflow-hidden rounded-full border-2 border-white">
                    <img
                      src={storyUser.user.avatar}
                      alt={storyUser.user.username}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <span className="max-w-[64px] truncate text-xs text-gray-700">
                  {storyUser.user.username}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <StoryViewer
        stories={storyItems}
        initialIndex={selectedStoryIndex}
        isOpen={storyViewerOpen}
        onClose={() => setStoryViewerOpen(false)}
        onStoryView={handleStoryViewed}
        currentUserId={currentUserId}
        statusViewersById={statusViewersById}
        statusViewersLoadingById={statusViewersLoadingById}
        onRequestStatusViewers={loadStatusViewers}
      />
    </>
  );
}
