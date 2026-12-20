'use client';

import { motion } from 'motion/react';

interface ActivityIndicatorProps {
  isOnline?: boolean;
  isTyping?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showTyping?: boolean;
}

export function ActivityIndicator({ 
  isOnline = false, 
  isTyping = false, 
  size = 'sm',
  showTyping = true 
}: ActivityIndicatorProps) {
  const sizeClasses = {
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5',
  };

  const dotSizes = {
    sm: 1.5,
    md: 2,
    lg: 2.5,
  };

  if (isTyping && showTyping) {
    return (
      <div className="flex items-center gap-0.5 px-2 py-1 bg-gray-100 rounded-full">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="bg-gray-600 rounded-full"
            style={{ width: dotSizes[size], height: dotSizes[size] }}
            animate={{
              y: [0, -3, 0],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              delay: i * 0.15,
            }}
          />
        ))}
      </div>
    );
  }

  if (isOnline) {
    return (
      <div className={`${sizeClasses[size]} bg-green-500 rounded-full border-2 border-white`} />
    );
  }

  return null;
}

export function ReadReceipt({ isRead = false }: { isRead?: boolean }) {
  return (
    <div className="flex items-center gap-0.5">
      <svg
        className={`w-4 h-4 ${isRead ? 'text-blue-500' : 'text-gray-400'}`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="20 6 9 17 4 12" />
        <polyline points="20 6 9 17 4 12" transform="translate(3, 0)" />
      </svg>
    </div>
  );
}



