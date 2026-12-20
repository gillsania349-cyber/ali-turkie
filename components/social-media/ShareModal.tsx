'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Send, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { socialClientApi } from '@/lib/social/client-api';
import { resolveSocialAvatar } from '@/lib/social/avatar';
import type { SocialFollowListItemVM, SocialUserSearchResponse } from '@/lib/social/types';
import { toast } from 'sonner';

type ContentType = 'post' | 'reel' | 'product';

interface ShareableItem {
  id?: string;
  type?: string;
  slug?: string | null;
  title?: string;
  caption?: string;
  imageUrl?: string;
  username?: string;
}

interface ShareUser {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  isFollowing: boolean;
}

interface ShareModalProps {
  item?: ShareableItem | null;
  shareUrl?: string;
  isOpen: boolean;
  onClose: () => void;
}

function mapUser(item: SocialFollowListItemVM): ShareUser {
  const username = item.username ?? 'user';
  return {
    id: item.user_id,
    username,
    displayName: item.display_name ?? username,
    avatar: resolveSocialAvatar(item.avatar_url),
    isFollowing: Boolean(item.is_following),
  };
}

function resolveContentType(value: unknown): ContentType | null {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase();
  if (normalized === 'post' || normalized === 'reel' || normalized === 'product') {
    return normalized;
  }
  return null;
}

export function ShareModal({ item, shareUrl, isOpen, onClose }: ShareModalProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<ShareUser[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  const contentType = resolveContentType(item?.type);
  const contentId = item?.id ?? null;

  const fallbackUrl = useMemo(() => {
    if (shareUrl) return shareUrl;
    if (typeof window !== 'undefined' && contentType && contentId) {
      if (contentType === 'post') {
        return `${window.location.origin}/social?post=${encodeURIComponent(contentId)}`;
      }
      if (contentType === 'reel') {
        return `${window.location.origin}/social?reel=${encodeURIComponent(contentId)}`;
      }
      return `${window.location.origin}/social/product/${encodeURIComponent(contentId)}`;
    }
    return typeof window !== 'undefined' ? window.location.href : '';
  }, [contentId, contentType, shareUrl]);

  const sharePath = useMemo(() => {
    if (!fallbackUrl) return null;
    if (typeof window === 'undefined') return null;
    try {
      const parsed = new URL(fallbackUrl, window.location.origin);
      if (parsed.origin !== window.location.origin) return null;
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      if (fallbackUrl.startsWith('/')) return fallbackUrl;
      return null;
    }
  }, [fallbackUrl]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const run = async () => {
      setIsLoadingUsers(true);
      try {
        const response = (await socialClientApi.searchUsers({
          q: searchQuery.trim() || undefined,
          limit: 40,
        })) as SocialUserSearchResponse;
        if (!active) return;
        setUsers((response.items ?? []).map(mapUser));
      } catch {
        if (active) {
          setUsers([]);
        }
      } finally {
        if (active) {
          setIsLoadingUsers(false);
        }
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [isOpen, searchQuery]);

  const handleCopyLink = async () => {
    if (!fallbackUrl) return;
    try {
      await navigator.clipboard.writeText(fallbackUrl);
      if (contentType && contentId) {
        await socialClientApi.shareContent(contentType, contentId, {
          channel: 'copy_link',
        });
      }
      setCopied(true);
      toast.success('Link copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Failed to copy link');
    }
  };

  const handleSendToUsers = async () => {
    if (selectedUsers.size === 0) {
      toast.error('Select at least one user');
      return;
    }

    setIsSending(true);
    try {
      const targets = Array.from(selectedUsers);
      let sentCount = 0;
      for (const targetUserId of targets) {
        try {
          const direct = (await socialClientApi.getOrCreateDirectThread({
            userId: targetUserId,
          })) as { threadId?: string };
          if (!direct?.threadId) continue;
          const shareBody = contentType ? `Shared a ${contentType}` : 'Shared from social feed';
          await socialClientApi.sendMessage(direct.threadId, {
            // Persist as text because backend message_type check does not accept "share".
            messageType: 'text',
            body: shareBody,
            metadata: {
              kind: 'content_share',
              contentType,
              contentId,
              shareUrl: fallbackUrl,
              sharePath,
              productSlug: item?.slug ?? null,
              previewTitle: item?.title ?? null,
              previewSubtitle: item?.caption ?? null,
              previewImageUrl: item?.imageUrl ?? null,
              previewUsername: item?.username ?? null,
            },
          });
          sentCount += 1;
        } catch {
          // Continue sending to remaining users.
        }
      }

      if (sentCount === 0) {
        toast.error('Failed to send share');
        return;
      }

      if (contentType && contentId) {
        try {
          await socialClientApi.shareContent(contentType, contentId, {
            channel: 'direct_message',
          });
        } catch {
          // Share analytics should not block successful direct messages.
        }
      }

      toast.success(`Sent to ${sentCount} ${sentCount === 1 ? 'person' : 'people'}`);
      if (sentCount < targets.length) {
        toast.error('Some shares could not be delivered');
      }
      setSelectedUsers(new Set());
      onClose();
    } catch {
      toast.error('Failed to send share');
    } finally {
      setIsSending(false);
    }
  };

  const toggleUserSelection = (userId: string) => {
    setSelectedUsers((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  if (!isMounted) return null;

  const modal = (
    <AnimatePresence>
      {isOpen ? (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10020] bg-black/60"
            onClick={onClose}
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed left-1/2 top-1/2 z-[10030] mx-4 w-full max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-white text-gray-900 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2 className="text-sm font-semibold text-gray-900">Share</h2>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-gray-700 transition-colors hover:bg-gray-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-gray-200 p-6">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => void handleCopyLink()}
                className="flex items-center gap-3 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-900"
              >
                {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy link'}
              </motion.button>
            </div>

            <div className="flex max-h-[420px] flex-col">
              <div className="px-6 py-4">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search users..."
                  className="w-full rounded-lg bg-gray-100 px-4 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400"
                />
              </div>

              <div className="flex-1 overflow-y-auto px-6 pb-4">
                {isLoadingUsers ? (
                  <div className="py-6 text-center text-xs text-gray-500">Loading users...</div>
                ) : (
                  <div className="space-y-1">
                    {users.map((user) => (
                      <motion.button
                        key={user.id}
                        onClick={() => toggleUserSelection(user.id)}
                        whileTap={{ scale: 0.98 }}
                        className="flex w-full items-center gap-3 rounded-lg p-3 transition-colors hover:bg-gray-50"
                      >
                        <img src={user.avatar} alt={user.username} className="h-10 w-10 rounded-full object-cover" />
                        <div className="min-w-0 flex-1 text-left">
                          <p className="truncate text-sm text-gray-900">{user.username}</p>
                          <p className="truncate text-xs text-gray-500">
                            {user.displayName}
                            {user.isFollowing ? ' - Following' : ''}
                          </p>
                        </div>
                        <div
                          className={`flex h-5 w-5 items-center justify-center rounded-full border transition-all ${
                            selectedUsers.has(user.id)
                              ? 'border-black bg-black text-white'
                              : 'border-gray-300'
                          }`}
                        >
                          {selectedUsers.has(user.id) ? <Check className="h-3 w-3" /> : null}
                        </div>
                      </motion.button>
                    ))}

                    {!users.length ? (
                      <div className="py-6 text-center text-xs text-gray-500">No users found.</div>
                    ) : null}
                  </div>
                )}
              </div>

              <div className="border-t border-gray-200 bg-white px-6 py-4">
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => void handleSendToUsers()}
                  disabled={isSending || selectedUsers.size === 0}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-black py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
                >
                  <Send className="h-4 w-4" />
                  {isSending
                    ? 'Sending...'
                    : selectedUsers.size > 0
                      ? `Send to ${selectedUsers.size} ${selectedUsers.size === 1 ? 'person' : 'people'}`
                      : 'Send'}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );

  return createPortal(modal, document.body);
}
