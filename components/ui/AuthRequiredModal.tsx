'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface AuthRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  loginPath?: string;
  signupPath?: string;
  emphasize?: 'login' | 'signup';
}

export default function AuthRequiredModal({
  isOpen,
  onClose,
  title = 'Authentication Required',
  message = 'You need to be logged in to access this feature. Please log in or create an account to continue.',
  loginPath = '/auth/login',
  signupPath = '/auth/signup',
  emphasize = 'login',
}: AuthRequiredModalProps) {
  const router = useRouter();

  useEffect(() => {
    if (isOpen) {
      // Get the scrollbar width
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      
      // Store original values
      const originalOverflow = document.body.style.overflow;
      const originalPaddingRight = document.body.style.paddingRight;
      
      // Prevent scrolling but keep scrollbar visible to prevent layout shift
      document.body.style.overflow = 'hidden';
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
      
      return () => {
        // Restore original values
        document.body.style.overflow = originalOverflow;
        document.body.style.paddingRight = originalPaddingRight;
      };
    }
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogin = () => {
    router.push(loginPath);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/20 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full p-8 z-10">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer p-1 hover:bg-gray-100 rounded-full"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Centered Content */}
        <div className="flex flex-col items-center text-center">
          {/* Icon */}
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 mb-4 shadow-lg">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>

          {/* Title */}
          <h3 className="text-2xl font-bold text-[#0F172A] mb-3">{title}</h3>
          
          {/* Message */}
          <p className="text-sm text-[#64748B] mb-8 max-w-sm leading-relaxed">{message}</p>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 w-full">
            {emphasize === 'signup' ? (
              <Link
                href={signupPath}
                onClick={onClose}
                className="w-full px-6 py-3 bg-[#18181B] text-white rounded-lg font-semibold hover:bg-[#0F172A] transition-all cursor-pointer text-center shadow-md hover:shadow-lg active:scale-[0.98]"
              >
                Create an account
              </Link>
            ) : (
              <button
                onClick={handleLogin}
                className="w-full px-6 py-3 bg-[#18181B] text-white rounded-lg font-semibold hover:bg-[#0F172A] transition-all cursor-pointer shadow-md hover:shadow-lg active:scale-[0.98]"
              >
                Log In
              </button>
            )}
            {emphasize === 'signup' ? (
              <button
                onClick={handleLogin}
                className="w-full px-6 py-3 bg-white border border-gray-300 text-[#18181B] rounded-lg font-semibold hover:bg-gray-50 hover:border-[#18181B] transition-all cursor-pointer shadow-sm hover:shadow-md active:scale-[0.98]"
              >
                I already have an account
              </button>
            ) : (
              <Link
                href={signupPath}
                onClick={onClose}
                className="w-full px-6 py-3 bg-white border border-gray-300 text-[#18181B] rounded-lg font-semibold hover:bg-gray-50 hover:border-[#18181B] transition-all cursor-pointer text-center shadow-sm hover:shadow-md active:scale-[0.98]"
              >
                Sign Up
              </Link>
            )}
            <button
              onClick={onClose}
              className="w-full px-4 py-2 text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer font-medium text-sm mt-2"
            >
              Maybe later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

