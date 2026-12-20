'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Heart, MessageCircle, Share2, Bookmark, MoreHorizontal, Volume2, VolumeX, Music, ChevronUp, ChevronDown, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { socialClientApi } from '@/lib/social/client-api';
import { resolveSocialAvatar } from '@/lib/social/avatar';
import type { SocialReelVM, SocialReelsResponse } from '@/lib/social/types';
import type { SeedReel } from '@/lib/social-media/server-loaders';
import { buildSessionReelOrder } from '@/lib/social-media/reels-ranking';
import { useSocialUi } from '@/lib/social-media/useSocialUi';
import { toast } from 'sonner';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { CommentSheet } from './CommentSheet';
import { ShareModal } from './ShareModal';

interface ReelViewerProps {
  initialReelId: string;
  isOpen: boolean;
  onClose: () => void;
}

type ReelMenuAction = {
  id: string;
  label: string;
  danger?: boolean;
  onClick: () => Promise<void> | void;
};

function profileHrefFromUsername(username?: string | null): string | null {
  const normalized = String(username ?? '').trim();
  if (!normalized) return null;
  if (['you', 'user', 'creator', 'seller'].includes(normalized.toLowerCase())) {
    return null;
  }
  return `/social/profile/${encodeURIComponent(normalized)}`;
}

function mapReel(reel: SocialReelVM): SeedReel {
  const username = (reel as any).username ?? 'creator';
  return {
    id: reel.id,
    type: 'reel',
    user: {
      id: reel.user_id ?? reel.id,
      username,
      displayName: (reel as any).display_name ?? username,
      avatar: resolveSocialAvatar((reel as any).avatar_url),
      followers: 0,
      following: 0,
      isFollowing: Boolean((reel as any).is_following),
      isVerified: false,
      isOnline: false,
    },
    thumbnail:
      reel.thumbnail_url ||
      reel.reel_url ||
      'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800',
    video: reel.reel_url ?? '',
    caption: reel.caption ?? '',
    likes: Number(reel.likes_count ?? 0),
    comments: Number(reel.comments_count ?? 0),
    views: Number(reel.views_count ?? 0),
    timestamp: reel.created_at ?? new Date().toISOString(),
  };
}

function reelShareUrl(reelId: string): string {
  if (typeof window === 'undefined') return `/social?reel=${reelId}`;
  return `${window.location.origin}/social?reel=${reelId}`;
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success('Link copied');
  } catch {
    toast.error('Failed to copy link');
  }
}

function ReelMenu({
  open,
  actions,
  onClose,
  anchorRef,
}: {
  open: boolean;
  actions: ReelMenuAction[];
  onClose: () => void;
  anchorRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current) return;
      const target = event.target as Node;
      if (menuRef.current.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;
      onClose();
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={menuRef}
      className="absolute right-full top-1/2 z-[210] mr-3 min-w-[170px] -translate-y-1/2 rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
    >
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          disabled={busyId === action.id}
          className={`block w-full px-3 py-2 text-left text-xs transition-colors hover:bg-gray-50 disabled:opacity-60 ${
            action.danger ? 'text-red-600' : 'text-gray-700'
          }`}
          onClick={() => {
            void (async () => {
              try {
                setBusyId(action.id);
                await action.onClick();
                onClose();
              } catch {
                toast.error('Action failed');
              } finally {
                setBusyId(null);
              }
            })();
          }}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}

export function ReelViewer({ initialReelId, isOpen, onClose }: ReelViewerProps) {
  const [allReels, setAllReels] = useState<SeedReel[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isLoadingReels, setIsLoadingReels] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const swipeConfidenceThreshold = 10000;
  const swipePower = (offset: number, velocity: number) => Math.abs(offset) * velocity;

  const currentReel = allReels[currentIndex] ?? null;

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setIsLoadingReels(true);
    void (async () => {
      try {
        const response = (await socialClientApi.getReels(60)) as SocialReelsResponse;
        const mapped = (response?.reels ?? []).map(mapReel);
        const sessionSeed = Date.now() ^ Math.floor(Math.random() * 100000);
        const ordered = buildSessionReelOrder(mapped, sessionSeed);
        if (!active) return;
        setAllReels(ordered);
        const index = ordered.findIndex((reel) => reel.id === initialReelId);
        setCurrentIndex(index >= 0 ? index : 0);
      } catch {
        if (active) {
          setAllReels([]);
        }
      } finally {
        if (active) {
          setIsLoadingReels(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [initialReelId, isOpen]);

  const handleNext = () => {
    if (!allReels.length) return;
    if (isTransitioning || currentIndex >= allReels.length - 1) return;
    setIsTransitioning(true);
    setDirection(1);
    setCurrentIndex(prev => prev + 1);
    setTimeout(() => setIsTransitioning(false), 300);
  };

  const handlePrevious = () => {
    if (!allReels.length) return;
    if (isTransitioning || currentIndex <= 0) return;
    setIsTransitioning(true);
    setDirection(-1);
    setCurrentIndex(prev => prev - 1);
    setTimeout(() => setIsTransitioning(false), 300);
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: { offset: { y: number }; velocity: { y: number } }) => {
    if (isTransitioning) return;
    const swipe = swipePower(info.offset.y, info.velocity.y);

    if (swipe < -swipeConfidenceThreshold) {
      handleNext();
    } else if (swipe > swipeConfidenceThreshold) {
      handlePrevious();
    }
  };

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handlePrevious();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentIndex, isTransitioning]);

  // Scroll wheel navigation with throttle
  useEffect(() => {
    if (!isOpen) return;

    let lastScrollTime = 0;
    const throttleDelay = 500;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const now = Date.now();
      
      if (now - lastScrollTime < throttleDelay) return;
      
      if (e.deltaY > 0) {
        handleNext();
        lastScrollTime = now;
      } else if (e.deltaY < 0) {
        handlePrevious();
        lastScrollTime = now;
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false });
      return () => container.removeEventListener('wheel', handleWheel);
    }
  }, [isOpen, currentIndex, isTransitioning]);

  const variants = {
    enter: (direction: number) => ({
      y: direction > 0 ? '100%' : '-100%',
      opacity: 0,
      scale: 0.9,
    }),
    center: {
      y: 0,
      opacity: 1,
      scale: 1,
    },
    exit: (direction: number) => ({
      y: direction > 0 ? '-100%' : '100%',
      opacity: 0,
      scale: 0.9,
    }),
  };

  if (!isOpen) return null;
  if (isLoadingReels || !currentReel) {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black"
        >
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="fixed left-4 top-4 z-[110] rounded-full bg-black/50 p-3 text-white backdrop-blur-md transition-colors hover:bg-black/70"
          >
            <X size={24} />
          </motion.button>
          <p className="text-sm text-white/80">
            {isLoadingReels ? 'Loading reels...' : 'No reels available.'}
          </p>
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black z-[100]"
        ref={containerRef}
        style={{ touchAction: 'none' }}
      >
        {/* Close Button */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={onClose}
          className="fixed top-4 left-4 z-[110] p-3 bg-black/50 backdrop-blur-md rounded-full text-white hover:bg-black/70 transition-colors"
        >
          <X size={24} />
        </motion.button>

        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={currentIndex}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.22}
            onDragEnd={handleDragEnd}
            whileDrag={{ scale: 0.985 }}
            transition={{
              y: { type: 'spring', stiffness: 240, damping: 28, mass: 0.95 },
              opacity: { duration: 0.25 },
              scale: { duration: 0.25 },
            }}
            className="absolute inset-0"
          >
            <ReelCard
              reel={currentReel}
              isActive
              onHideReel={(reelId) => {
                setAllReels((previous) => {
                  const removedIndex = previous.findIndex((entry) => entry.id === reelId);
                  if (removedIndex < 0) return previous;
                  const next = previous.filter((entry) => entry.id !== reelId);
                  setCurrentIndex((current) => {
                    if (!next.length) return 0;
                    if (current > removedIndex) return current - 1;
                    return Math.min(current, next.length - 1);
                  });
                  return next;
                });
              }}
            />
          </motion.div>
        </AnimatePresence>

        {/* Desktop Navigation Arrows */}
        <div className="hidden lg:flex fixed left-8 top-1/2 -translate-y-1/2 flex-col gap-4 z-[105]">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            className={`p-4 rounded-full backdrop-blur-md transition-all ${
              currentIndex === 0
                ? 'bg-white/10 text-white/30 cursor-not-allowed'
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            <ChevronUp size={28} strokeWidth={2.5} />
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleNext}
            disabled={!allReels.length || currentIndex === allReels.length - 1}
            className={`p-4 rounded-full backdrop-blur-md transition-all ${
              currentIndex === allReels.length - 1
                ? 'bg-white/10 text-white/30 cursor-not-allowed'
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            <ChevronDown size={28} strokeWidth={2.5} />
          </motion.button>
        </div>

        {/* Progress Indicator */}
        <div className="fixed top-4 right-4 z-[105]">
          <div className="text-white text-xs bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-full">
            {allReels.length ? currentIndex + 1 : 0} / {allReels.length}
          </div>
        </div>

        {/* Navigation Hints (Mobile) */}
        <div className="lg:hidden fixed left-1/2 bottom-24 -translate-x-1/2 z-[100] pointer-events-none">
          <div className="flex items-center gap-2 text-white/40 text-xs bg-black/30 backdrop-blur-sm px-4 py-2 rounded-full">
            <span>Swipe to navigate</span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function ReelCard({
  reel,
  isActive,
  onHideReel,
}: {
  reel: SeedReel;
  isActive: boolean;
  onHideReel: (reelId: string) => void;
}) {
  const {
    likedPosts,
    savedPosts,
    followedUsers,
    toggleLikePost,
    toggleSavePost,
    toggleFollowUser,
  } = useSocialUi();
  const [isMuted, setIsMuted] = useState(true);
  const [commentSheetOpen, setCommentSheetOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [isSaveLoading, setIsSaveLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuAnchorRef = useRef<HTMLDivElement | null>(null);
  const [isFollowing, setIsFollowing] = useState(
    Boolean(reel.user.isFollowing || followedUsers.has(reel.user.id)),
  );
  const videoRef = useRef<HTMLVideoElement>(null);

  const isLiked = likedPosts.has(reel.id);
  const isSaved = savedPosts.has(reel.id);
  const profileHref = profileHrefFromUsername(reel.user.username);

  useEffect(() => {
    setIsFollowing(Boolean(reel.user.isFollowing || followedUsers.has(reel.user.id)));
  }, [reel.user.id, reel.user.isFollowing, followedUsers]);

  useEffect(() => {
    if (isActive && videoRef.current) {
      videoRef.current.play().catch(() => {});
    } else if (videoRef.current) {
      videoRef.current.pause();
    }
  }, [isActive]);

  const handleLike = () => {
    toggleLikePost(reel.id);
    if (!isLiked) {
      toast.success('Liked!');
    }
  };

  const handleSave = async () => {
    if (isSaveLoading) return;
    const wasSaved = isSaved;
    toggleSavePost(reel.id);
    setIsSaveLoading(true);
    try {
      if (!wasSaved) {
        await socialClientApi.saveContent('reel', reel.id);
        toast.success('Saved');
      } else {
        await socialClientApi.unsaveContent('reel', reel.id);
        toast.success('Removed from saved');
      }
    } catch {
      toggleSavePost(reel.id);
      toast.error('Failed to update bookmark');
    } finally {
      setIsSaveLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!profileHref || !reel.user.username) {
      toast.error('Profile not available');
      return;
    }
    if (isFollowLoading) return;
    const next = !isFollowing;
    setIsFollowLoading(true);
    setIsFollowing(next);
    toggleFollowUser(reel.user.id);
    try {
      if (next) {
        await socialClientApi.followProfile(reel.user.username);
      } else {
        await socialClientApi.unfollowProfile(reel.user.username);
      }
      toast.success(next ? 'Following' : 'Unfollowed');
    } catch {
      setIsFollowing(!next);
      toggleFollowUser(reel.user.id);
      toast.error('Failed to update follow');
    } finally {
      setIsFollowLoading(false);
    }
  };

  const menuActions: ReelMenuAction[] = useMemo(
    () => [
      {
        id: 'copy-link',
        label: 'Copy link',
        onClick: async () => copyText(reelShareUrl(reel.id)),
      },
      {
        id: 'hide',
        label: 'Hide',
        onClick: async () => {
          await socialClientApi.hideContent('reel', reel.id, { reason: 'hide' });
          onHideReel(reel.id);
          toast.success('Reel hidden');
        },
      },
      {
        id: 'not-interested',
        label: 'Not interested',
        onClick: async () => {
          await socialClientApi.hideContent('reel', reel.id, { reason: 'not_interested' });
          onHideReel(reel.id);
          toast.success('We will show less like this');
        },
      },
      {
        id: 'report',
        label: 'Report',
        danger: true,
        onClick: async () => {
          await socialClientApi.reportContent('reel', reel.id, { reason: 'spam' });
          toast.success('Reported');
        },
      },
    ],
    [onHideReel, reel.id],
  );

  return (
    <>
      <div className="relative w-full h-full flex items-center justify-center">
        {/* Video/Image */}
        <div className="relative w-full max-w-md h-full">
          <img
            src={reel.thumbnail}
            alt={reel.caption}
            className="w-full h-full object-cover"
          />

          {/* Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60 pointer-events-none" />

          {/* Top Info */}
          <div className="absolute top-0 left-0 right-0 pt-16 lg:pt-4 px-4 z-10">
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                {profileHref ? (
                  <Link href={profileHref}>
                    <img
                      src={reel.user.avatar}
                      alt={reel.user.username}
                      className="w-10 h-10 rounded-full object-cover border-2 border-white"
                    />
                  </Link>
                ) : (
                  <img
                    src={reel.user.avatar}
                    alt={reel.user.username}
                    className="w-10 h-10 rounded-full object-cover border-2 border-white"
                  />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    {profileHref ? (
                      <Link href={profileHref} className="text-sm font-medium hover:underline">
                        {reel.user.username}
                      </Link>
                    ) : (
                      <span className="text-sm font-medium">{reel.user.username}</span>
                    )}
                    {reel.user.isVerified && (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                      </svg>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleFollowToggle()}
                    disabled={isFollowLoading || !profileHref}
                    className="mt-1 h-7 w-[92px] rounded-full bg-white/20 px-3 py-1 text-xs text-white/90 backdrop-blur-sm transition hover:bg-white/30 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isFollowLoading ? '...' : isFollowing ? 'Following' : 'Follow'}
                  </button>
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsMuted(!isMuted)}
                className="p-2 bg-black/50 backdrop-blur-sm rounded-full"
              >
                {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </motion.button>
            </div>
          </div>

          {/* Bottom Content */}
          <div className="absolute bottom-0 left-0 right-0 px-4 pb-20 lg:pb-8 z-10 text-white">
            <div className="max-w-md">
              <p className="text-sm mb-2 line-clamp-2">
                <TranslatedText text={reel.caption} />
              </p>
              
              {/* Music */}
              <div className="flex items-center gap-2 text-xs text-white/90 mb-3">
                <Music size={14} />
                <span className="truncate">Original audio</span>
              </div>

              {/* Hashtags */}
              <div className="flex flex-wrap gap-2 text-xs text-white/90">
                {reel.caption.split(' ').filter(word => word.startsWith('#')).map((tag, i) => (
                  <span key={i} className="hover:underline cursor-pointer">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="absolute right-4 bottom-24 lg:bottom-12 flex flex-col items-center gap-4 text-white z-10">
            {/* Like */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleLike}
              className="flex flex-col items-center gap-1"
            >
              <motion.div
                animate={isLiked ? { scale: [1, 1.2, 1] } : {}}
                transition={{ duration: 0.3 }}
                className={`p-3 rounded-full ${isLiked ? 'bg-red-500' : 'bg-black/50 backdrop-blur-sm'}`}
              >
                <Heart
                  size={24}
                  fill={isLiked ? 'white' : 'none'}
                  className={isLiked ? 'text-white' : ''}
                />
              </motion.div>
              <span className="text-xs font-medium">{formatCount(reel.likes)}</span>
            </motion.button>

            {/* Comment */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setCommentSheetOpen(true)}
              className="flex flex-col items-center gap-1"
            >
              <div className="p-3 bg-black/50 backdrop-blur-sm rounded-full">
                <MessageCircle size={24} />
              </div>
              <span className="text-xs font-medium">{formatCount(reel.comments)}</span>
            </motion.button>

            {/* Share */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setShareModalOpen(true)}
              className="flex flex-col items-center gap-1"
            >
              <div className="p-3 bg-black/50 backdrop-blur-sm rounded-full">
                <Share2 size={24} />
              </div>
              <span className="text-xs font-medium">Share</span>
            </motion.button>

            {/* Save */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => void handleSave()}
              disabled={isSaveLoading}
              className="flex flex-col items-center gap-1"
            >
              <div className="p-3 bg-black/50 backdrop-blur-sm rounded-full">
                <Bookmark size={24} fill={isSaved ? 'white' : 'none'} />
              </div>
            </motion.button>

            <div ref={menuAnchorRef} className="relative">
              <motion.button
                whileTap={{ scale: 0.9 }}
                className="flex flex-col items-center gap-1"
                onClick={() => setMenuOpen((previous) => !previous)}
              >
                <div className="p-3 bg-black/50 backdrop-blur-sm rounded-full">
                  <MoreHorizontal size={24} />
                </div>
              </motion.button>
              <ReelMenu
                open={menuOpen}
                actions={menuActions}
                onClose={() => setMenuOpen(false)}
                anchorRef={menuAnchorRef}
              />
            </div>

            {/* Creator Avatar (Spinning) */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
              className="mt-2"
            >
              {profileHref ? (
                <Link href={profileHref}>
                  <img
                    src={reel.user.avatar}
                    alt={reel.user.username}
                    className="w-10 h-10 rounded-full border-2 border-white object-cover"
                  />
                </Link>
              ) : (
                <img
                  src={reel.user.avatar}
                  alt={reel.user.username}
                  className="w-10 h-10 rounded-full border-2 border-white object-cover"
                />
              )}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Comment Sheet */}
      <CommentSheet
        post={reel as any}
        isOpen={commentSheetOpen}
        onClose={() => setCommentSheetOpen(false)}
      />

      {/* Share Modal */}
      <ShareModal
        item={{
          id: reel.id,
          type: 'reel',
          title: reel.user.displayName || reel.user.username,
          caption: reel.caption,
          imageUrl: reel.thumbnail,
          username: reel.user.username,
        }}
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        shareUrl={reelShareUrl(reel.id)}
      />
    </>
  );
}

function formatCount(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}




