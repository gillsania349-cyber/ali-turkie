'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X,
  Heart,
  Send,
  Volume2,
  VolumeX,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useSocialUi } from '@/lib/social-media/useSocialUi';
import type { SocialStatusViewerVM } from '@/lib/social/types';
import { resolveSocialAvatar } from '@/lib/social/avatar';

interface StoryUser {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  isVerified?: boolean;
}

interface Story {
  id: string;
  user: StoryUser;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  thumbnailUrl?: string | null;
  timestamp: Date;
  duration?: number; // in seconds, default 5
  caption?: string | null;
  viewsCount?: number;
}

interface StoryViewerProps {
  stories: Story[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  onStoryView?: (story: Story) => void;
  currentUserId?: string | null;
  statusViewersById?: Record<string, SocialStatusViewerVM[]>;
  statusViewersLoadingById?: Record<string, boolean>;
  onRequestStatusViewers?: (statusId: string) => Promise<void> | void;
}

export function StoryViewer({
  stories,
  initialIndex = 0,
  isOpen,
  onClose,
  onStoryView,
  currentUserId = null,
  statusViewersById = {},
  statusViewersLoadingById = {},
  onRequestStatusViewers,
}: StoryViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [viewerModalOpen, setViewerModalOpen] = useState(false);
  const { markStoryViewed } = useSocialUi();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastMarkedStoryIdRef = useRef<string | null>(null);

  const currentStory = stories[currentIndex];
  const storyDuration = (currentStory?.duration || 5) * 1000;
  const isOwnStory =
    Boolean(currentUserId) &&
    Boolean(currentStory?.user?.id) &&
    currentStory?.user?.id === currentUserId;
  const ownStoryViewers = currentStory
    ? statusViewersById[currentStory.id] ?? []
    : [];
  const isViewersLoading = currentStory
    ? Boolean(statusViewersLoadingById[currentStory.id])
    : false;
  const totalViewersCount = currentStory
    ? Math.max(Number(currentStory.viewsCount ?? 0), ownStoryViewers.length)
    : 0;

  const clampIndex = (index: number) =>
    Math.max(0, Math.min(index, Math.max(stories.length - 1, 0)));

  useEffect(() => {
    if (!isOpen || stories.length === 0) return;
    const nextIndex = clampIndex(initialIndex);
    setCurrentIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    setProgress(0);
  }, [initialIndex, isOpen, stories.length]);

  useEffect(() => {
    if (!isOpen || isPaused) return;

    setProgress(0);
    const startTime = Date.now();

    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = (elapsed / storyDuration) * 100;

      if (newProgress >= 100) {
        // Inline the handleNext logic to avoid closure issues
        setCurrentIndex((prevIndex) => {
          if (prevIndex < stories.length - 1) {
            return prevIndex + 1;
          } else {
            onClose();
            return prevIndex;
          }
        });
      } else {
        setProgress(newProgress);
      }
    }, 50);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [currentIndex, isOpen, isPaused, storyDuration, stories.length, onClose]);

  useEffect(() => {
    if (!isOpen || !currentStory) return;
    if (lastMarkedStoryIdRef.current === currentStory.id) return;

    lastMarkedStoryIdRef.current = currentStory.id;
    markStoryViewed(currentStory.user.id);
    onStoryView?.(currentStory);
  }, [currentStory, isOpen, onStoryView, markStoryViewed]);

  useEffect(() => {
    if (isOpen) return;
    lastMarkedStoryIdRef.current = null;
  }, [isOpen]);

  useEffect(() => {
    setViewerModalOpen(false);
  }, [currentStory?.id, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrevious();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, currentIndex, stories.length, onClose]);

  const handleNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setProgress(0);
    }
  };

  const handleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;

    if (x < width / 2) {
      handlePrevious();
    } else {
      handleNext();
    }
  };

  if (!currentStory) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black z-50 flex items-center justify-center"
        >
          {/* Progress Bars */}
          <div className="absolute top-0 left-0 right-0 flex gap-1 p-3 z-10">
            {stories.map((_, index) => (
              <div key={index} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-white"
                  style={{
                    width: index < currentIndex ? '100%' : index === currentIndex ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Header */}
          <div className="absolute top-0 left-0 right-0 pt-5 px-4 z-10">
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <img
                  src={currentStory.user.avatar}
                  alt={currentStory.user.username}
                  className="w-9 h-9 rounded-full object-cover border-2 border-white"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{currentStory.user.username}</span>
                    {currentStory.user.isVerified && (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                      </svg>
                    )}
                  </div>
                  <span className="text-xs text-white/80">
                    {formatStoryTime(currentStory.timestamp)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsMuted(!isMuted)}
                  className="p-2"
                >
                  {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  className="p-2"
                >
                  <X size={24} />
                </motion.button>
              </div>
            </div>
          </div>

          {/* Story Content */}
          <div
            className="relative w-full h-full max-w-md max-h-screen"
            onClick={handleTap}
            onMouseDown={() => setIsPaused(true)}
            onMouseUp={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
          >
            {currentStory.mediaType === 'video' ? (
              <video
                key={currentStory.id}
                src={currentStory.mediaUrl}
                muted={isMuted}
                autoPlay
                playsInline
                className="h-full w-full object-contain"
              />
            ) : (
              <img
                src={currentStory.mediaUrl}
                alt="Story"
                className="h-full w-full object-contain"
              />
            )}
          </div>

          {/* Bottom Actions */}
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/50 to-transparent z-10">
            {isOwnStory ? (
              <div className="mx-auto mb-3 max-w-md rounded-xl border border-white/20 bg-black/35 p-2.5 text-white">
                <button
                  type="button"
                  className="mb-2 inline-flex items-center gap-2 text-xs hover:text-white/85"
                  onClick={() => {
                    if (currentStory) {
                      void onRequestStatusViewers?.(currentStory.id);
                    }
                    setViewerModalOpen(true);
                  }}
                >
                  <Eye size={14} />
                  <span>
                    Viewed by{' '}
                    {totalViewersCount}
                  </span>
                </button>
                <p className="text-[11px] text-white/80">
                  {totalViewersCount === 0
                    ? 'No viewers yet.'
                    : 'Tap to view the full viewer list.'}
                </p>
              </div>
            ) : null}

            {!isOwnStory ? (
              <div className="max-w-md mx-auto flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Send message"
                  className="flex-1 px-4 py-2.5 bg-transparent border border-white/30 rounded-full text-white placeholder-white/60 text-sm outline-none"
                  onFocus={() => setIsPaused(true)}
                  onBlur={() => setIsPaused(false)}
                />
                <motion.button whileTap={{ scale: 0.9 }} className="text-white">
                  <Heart size={24} />
                </motion.button>
                <motion.button whileTap={{ scale: 0.9 }} className="text-white">
                  <Send size={24} />
                </motion.button>
              </div>
            ) : null}
          </div>

          {/* Navigation Hints */}
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1/3 h-full cursor-w-resize" onClick={handlePrevious} />
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1/3 h-full cursor-e-resize" onClick={handleNext} />
          <button
            type="button"
            aria-label="Previous story"
            onClick={(event) => {
              event.stopPropagation();
              handlePrevious();
            }}
            className="absolute left-3 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/35 p-1.5 text-white backdrop-blur hover:bg-black/50"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="Next story"
            onClick={(event) => {
              event.stopPropagation();
              handleNext();
            }}
            className="absolute right-3 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/35 p-1.5 text-white backdrop-blur hover:bg-black/50"
          >
            <ChevronRight size={18} />
          </button>

          <AnimatePresence>
            {viewerModalOpen ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 flex items-end justify-center bg-black/60 p-3 sm:items-center"
                onClick={() => setViewerModalOpen(false)}
              >
                <motion.div
                  initial={{ y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 16, opacity: 0 }}
                  className="w-full max-w-sm overflow-hidden rounded-2xl bg-white text-black"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                    <p className="text-sm">Viewers ({totalViewersCount})</p>
                    <button
                      type="button"
                      onClick={() => setViewerModalOpen(false)}
                      className="rounded-full p-1 hover:bg-gray-100"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="max-h-72 overflow-y-auto p-2">
                    {isViewersLoading ? (
                      <p className="py-8 text-center text-sm text-gray-500">
                        Loading viewers...
                      </p>
                    ) : ownStoryViewers.length > 0 ? (
                      ownStoryViewers.map((viewer) => {
                        const username = String(viewer.username ?? '').trim();
                        const profileHref = username
                          ? `/social/profile/${encodeURIComponent(username)}`
                          : null;
                        const row = (
                          <>
                            <img
                              src={resolveSocialAvatar(viewer.avatar_url)}
                              alt={viewer.username || 'viewer'}
                              className="h-9 w-9 rounded-full object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm text-black">
                                {viewer.display_name || viewer.username || 'user'}
                              </p>
                              <p className="truncate text-xs text-gray-500">
                                @{viewer.username || 'user'}
                              </p>
                            </div>
                          </>
                        );

                        return profileHref ? (
                          <Link
                            key={`${currentStory?.id}-${viewer.user_id}`}
                            href={profileHref}
                            onClick={() => {
                              setViewerModalOpen(false);
                              onClose();
                            }}
                            className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-gray-50"
                          >
                            {row}
                          </Link>
                        ) : (
                          <div
                            key={`${currentStory?.id}-${viewer.user_id}`}
                            className="flex items-center gap-3 rounded-lg px-2 py-2"
                          >
                            {row}
                          </div>
                        );
                      })
                    ) : (
                      <p className="py-8 text-center text-sm text-gray-500">
                        {totalViewersCount > 0
                          ? 'Viewer details are still syncing.'
                          : 'No viewers yet.'}
                      </p>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function formatStoryTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));

  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  return 'yesterday';
}



