'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { sanitizeRedirectPath } from '@/lib/social/auth-redirect';

function AuthCallbackContent() {
  const router = useRouter();
  const { login } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Get tokens from URL hash (Supabase OAuth redirect)
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');

        if (accessToken && refreshToken) {
          // Try to decode token to get user info
          let userInfo = { name: '', email: '' };
          try {
            const tokenParts = accessToken.split('.');
            if (tokenParts.length === 3) {
              const payload = JSON.parse(atob(tokenParts[1]));
              userInfo = {
                name: payload.user_metadata?.display_name || payload.user_metadata?.full_name || payload.email?.split('@')[0] || '',
                email: payload.email || ''
              };
            }
          } catch (e) {
            // Use empty userInfo if decoding fails
          }
          
          // Use global auth context login
          await login(accessToken, refreshToken, userInfo);
          
          setStatus('success');
          
          // Get redirect URL from sessionStorage (set during OAuth initiation)
          const redirectUrl = sanitizeRedirectPath(
            sessionStorage.getItem('oauth_redirect'),
            '/',
          );
          sessionStorage.removeItem('oauth_redirect'); // Clean up
          
          // Redirect after a short delay
          setTimeout(() => {
            router.push(redirectUrl);
          }, 2000);
        } else {
          setError('Authentication failed. Please try again.');
          setStatus('error');
        }
      } catch (err: any) {
        setError(err.message || 'An error occurred during authentication');
        setStatus('error');
      }
    };

    handleCallback();
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md text-center">
        <Link href="/" className="inline-block mb-8">
          <h1 className="text-2xl font-bold text-[#0F172A]">Gedikpascha</h1>
        </Link>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8">
          {status === 'loading' && (
            <div className="space-y-4">
              <div className="mx-auto w-16 h-16 border-4 border-[#18181B] border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm text-[#64748B]">Completing authentication...</p>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-4">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-[#0F172A]">Authentication successful!</h3>
              <p className="text-sm text-[#64748B]">Redirecting you...</p>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-4">
              <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-[#0F172A]">Authentication failed</h3>
              <p className="text-sm text-red-600">{error}</p>
              <Link
                href="/auth/login"
                className="inline-block mt-4 px-4 py-2 bg-[#18181B] text-white rounded-lg font-medium hover:bg-[#0F172A] transition-colors"
              >
                Back to login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md text-center">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8">
            <div className="space-y-4">
              <div className="mx-auto w-16 h-16 border-4 border-[#18181B] border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm text-[#64748B]">Loading...</p>
            </div>
          </div>
        </div>
      </div>
    }>
      <AuthCallbackContent />
    </Suspense>
  );
}
