'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { socialClientApi } from '@/lib/social/client-api';
import { resolveSocialAvatar } from '@/lib/social/avatar';
import type { SocialFollowListItemVM, SocialUserSearchResponse } from '@/lib/social/types';
import { toast } from 'sonner';

interface SuggestedUser {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  bio?: string;
  isVerified?: boolean;
  isFollowing: boolean;
}

interface SuggestedUsersProps {
  horizontal?: boolean;
}

function mapUser(item: SocialFollowListItemVM): SuggestedUser {
  const username = String(item.username ?? '').trim() || 'user';
  const followers = Number(item.followers_count ?? 0);
  const reputation = Number(item.ranking_meta?.trust ?? 0);
  return {
    id: item.user_id ?? username,
    username,
    displayName: item.display_name ?? username,
    avatar: resolveSocialAvatar(item.avatar_url),
    bio: followers ? `${followers.toLocaleString()} followers` : undefined,
    isVerified: reputation >= 0.7,
    isFollowing: Boolean(item.is_following),
  };
}

export function SuggestedUsers({ horizontal = false }: SuggestedUsersProps) {
  const router = useRouter();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [users, setUsers] = useState<SuggestedUser[]>([]);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = (await socialClientApi.getSuggestedUsers({
          limit: 18,
        })) as SocialUserSearchResponse;
        if (!active) return;
        setUsers((response.items ?? []).map(mapUser));
      } catch {
        if (active) setUsers([]);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const visibleUsers = useMemo(
    () => users.filter((user) => !dismissed.has(user.id) && !user.isFollowing),
    [dismissed, users],
  );

  const handleDismiss = (userId: string) => {
    setDismissed((prev) => new Set(prev).add(userId));
  };

  const handleFollowToggle = async (userId: string) => {
    if (pendingUserId) return;
    const target = users.find((user) => user.id === userId);
    if (!target?.username) return;

    const nextFollowing = !target.isFollowing;
    setPendingUserId(userId);
    setUsers((previous) =>
      previous.map((user) =>
        user.id === userId ? { ...user, isFollowing: nextFollowing } : user,
      ),
    );

    try {
      if (nextFollowing) {
        await socialClientApi.followProfile(target.username);
      } else {
        await socialClientApi.unfollowProfile(target.username);
      }
      toast.success(nextFollowing ? 'Following' : 'Unfollowed');
    } catch (error) {
      setUsers((previous) =>
        previous.map((user) =>
          user.id === userId ? { ...user, isFollowing: !nextFollowing } : user,
        ),
      );
      toast.error(
        error instanceof Error ? error.message : 'Failed to update follow state',
      );
    } finally {
      setPendingUserId(null);
    }
  };

  const openUserProfile = (username: string) => {
    const normalized = String(username ?? '').trim();
    if (!normalized) return;
    router.push(`/social/profile/${encodeURIComponent(normalized)}`);
  };

  if (visibleUsers.length === 0) return null;

  if (horizontal) {
    return (
      <div className="border-b border-gray-200 py-4">
        <div className="mb-3 flex items-center justify-between px-4">
          <h3 className="text-sm font-medium text-gray-900">Suggested for you</h3>
          <Link
            href="/social/explore?tab=users"
            className="text-xs text-gray-600 hover:text-gray-900"
          >
            See All
          </Link>
        </div>

        <div className="overflow-x-auto px-4 scrollbar-hide">
          <div className="flex gap-3 pb-2">
            <AnimatePresence mode="popLayout">
              {visibleUsers.slice(0, 8).map((user) => (
                <motion.div
                  key={user.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="relative w-[140px] flex-shrink-0 cursor-pointer rounded-xl border border-gray-200 p-3"
                  onClick={() => openUserProfile(user.username)}
                >
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={(event) => {
                      event.stopPropagation();
                      handleDismiss(user.id);
                    }}
                    className="absolute right-2 top-2 z-10 rounded-full p-1 transition-colors hover:bg-gray-100"
                  >
                    <X className="h-3 w-3 text-gray-400" />
                  </motion.button>

                  <div className="flex flex-col items-center text-center">
                    <div className="relative mb-2">
                      <img src={user.avatar} alt={user.username} className="h-16 w-16 rounded-full object-cover" />
                      {user.isVerified ? (
                        <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white">
                          <svg className="h-4 w-4 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                          </svg>
                        </div>
                      ) : null}
                    </div>
                    <p className="mb-0.5 w-full truncate text-xs font-medium">{user.username}</p>
                    <p className="mb-2 flex h-8 w-full items-center justify-center truncate text-[10px] text-gray-500">
                      {user.bio}
                    </p>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      disabled={pendingUserId === user.id}
                      onClick={(event) => {
                        event.stopPropagation();
                        void handleFollowToggle(user.id);
                      }}
                      className="w-full rounded-lg bg-black px-3 py-1.5 text-xs text-white transition-colors hover:bg-gray-800"
                    >
                      {pendingUserId === user.id ? 'Please wait' : 'Follow'}
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-gray-200 px-4 py-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm text-gray-600">Suggested for you</h3>
      </div>

      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {visibleUsers.map((user) => (
            <motion.div
              key={user.id}
              layout
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex cursor-pointer items-center gap-3"
              onClick={() => openUserProfile(user.username)}
            >
              <img
                src={user.avatar}
                alt={user.username}
                className="h-11 w-11 flex-shrink-0 rounded-full object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm">{user.username}</p>
                  {user.isVerified ? (
                    <svg className="h-3.5 w-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                    </svg>
                  ) : null}
                </div>
                <p className="truncate text-xs text-gray-500">{user.bio}</p>
              </div>
              <div className="flex items-center gap-2">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  disabled={pendingUserId === user.id}
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleFollowToggle(user.id);
                  }}
                  className="rounded-lg bg-black px-4 py-1.5 text-xs text-white transition-colors hover:bg-gray-800"
                >
                  {pendingUserId === user.id ? 'Please wait' : 'Follow'}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={(event) => {
                    event.stopPropagation();
                    handleDismiss(user.id);
                  }}
                  className="rounded-full p-1.5 transition-colors hover:bg-gray-100"
                >
                  <X className="h-4 w-4 text-gray-400" />
                </motion.button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
