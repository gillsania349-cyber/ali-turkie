'use client';

import { useState, useRef, useCallback } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'motion/react';
import { RefreshCw } from 'lucide-react';

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
}

export function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const startY = useRef(0);
  const pullDistance = useMotionValue(0);

  const PULL_THRESHOLD = 80;
  const MAX_PULL = 120;

  // Transform pull distance to rotation
  const rotation = useTransform(pullDistance, [0, MAX_PULL], [0, 360]);
  const opacity = useTransform(pullDistance, [0, PULL_THRESHOLD], [0, 1]);
  const scale = useTransform(pullDistance, [0, PULL_THRESHOLD, MAX_PULL], [0.5, 1, 1.1]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    // Only start pull if at the top of the page
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    if (scrollTop === 0 && !isRefreshing) {
      startY.current = e.touches[0].clientY;
      setIsPulling(true);
    }
  }, [isRefreshing]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isPulling || isRefreshing) return;

    const currentY = e.touches[0].clientY;
    const diff = currentY - startY.current;

    if (diff > 0) {
      // Apply resistance to the pull
      const distance = Math.min(diff * 0.5, MAX_PULL);
      pullDistance.set(distance);
    }
  }, [isPulling, isRefreshing, pullDistance]);

  const handleTouchEnd = useCallback(async () => {
    if (!isPulling || isRefreshing) return;

    const currentPull = pullDistance.get();
    setIsPulling(false);

    if (currentPull >= PULL_THRESHOLD) {
      // Trigger refresh
      setIsRefreshing(true);
      
      // Animate to refresh position
      await animate(pullDistance, 60, {
        type: 'spring',
        stiffness: 300,
        damping: 30,
      });

      try {
        await onRefresh();
      } finally {
        // Animate back to 0
        await animate(pullDistance, 0, {
          type: 'spring',
          stiffness: 300,
          damping: 30,
        });
        setIsRefreshing(false);
      }
    } else {
      // Snap back
      animate(pullDistance, 0, {
        type: 'spring',
        stiffness: 300,
        damping: 30,
      });
    }
  }, [isPulling, isRefreshing, pullDistance, onRefresh]);

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden"
    >
      {/* Pull to Refresh Indicator */}
      <motion.div
        style={{
          y: pullDistance,
        }}
        className="pointer-events-none absolute top-0 left-0 right-0 flex justify-center"
      >
        <motion.div
          style={{
            opacity,
            scale,
            rotate: isRefreshing ? undefined : rotation,
          }}
          animate={isRefreshing ? { rotate: 360 } : {}}
          transition={isRefreshing ? { duration: 1, repeat: Infinity, ease: 'linear' } : {}}
          className="mt-4 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center"
        >
          <RefreshCw className="w-5 h-5 text-gray-700" />
        </motion.div>
      </motion.div>

      {/* Content */}
      <motion.div
        style={{
          y: pullDistance,
        }}
        className="relative z-0"
      >
        {children}
      </motion.div>
    </div>
  );
}



