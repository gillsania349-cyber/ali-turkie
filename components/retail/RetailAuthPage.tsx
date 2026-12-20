'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { authApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { sanitizeRedirectPath } from '@/lib/social/auth-redirect';

type Tab = 'signin' | 'signup';

export default function RetailAuthPage({ initialTab = 'signin' }: { initialTab?: Tab }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const [tab, setTab] = useState<Tab>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [signupSuccess, setSignupSuccess] = useState(false);

  const resolveRedirectUrl = () => {
    const raw = searchParams.get('redirect');
    return sanitizeRedirectPath(raw, '/retail');
  };

  const mapLoginError = (err: any) => {
    const rawMsg = (err?.message || '').toLowerCase();
    if (rawMsg.includes('network') || rawMsg.includes('backend server') || rawMsg.includes('econnrefused')) {
      return 'Unable to connect to the server. Please check your internet connection and try again.';
    }
    if (
      rawMsg.includes('incorrect email or password') ||
      rawMsg.includes('invalid login') ||
      rawMsg.includes('invalid email or password')
    ) {
      return 'Incorrect email or password. Please check your credentials and try again.';
    }
    if (rawMsg.includes('email not confirmed') || rawMsg.includes('not been verified')) {
      return 'Your email has not been verified yet. Please check your inbox for a verification link.';
    }
    if (rawMsg.includes('too many') || rawMsg.includes('rate limit')) {
      return 'Too many login attempts. Please wait a moment and try again.';
    }
    if (rawMsg.includes('suspended') || rawMsg.includes('banned')) {
      return 'Your account has been suspended. Please contact support.';
    }
    if (rawMsg.includes('no account') || rawMsg.includes('user not found') || rawMsg.includes('sign up first')) {
      return 'No account found with this email. Please sign up first.';
    }
    return err?.message || 'Something went wrong. Please try again.';
  };

  const switchTab = (next: Tab) => {
    setTab(next);
    setError('');
    setSignupSuccess(false);
  };

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    setIsLoading(true);
    try {
      const response: any = await authApi.login(email, password);
      if (response.access_token && response.refresh_token) {
        let userInfo;
        if (response.user) {
          const displayName =
            response.user.user_metadata?.display_name ||
            response.user.user_metadata?.Display_name ||
            response.user.user_metadata?.full_name ||
            response.user.user_metadata?.fullName;
          userInfo = {
            name: displayName || response.user.email?.split('@')[0] || '',
            email: response.user.email || '',
          };
        } else {
          userInfo = { name: email.split('@')[0] || '', email };
        }
        await login(response.access_token, response.refresh_token, userInfo);
        router.push(resolveRedirectUrl());
      } else {
        setError('Login failed. Please try again.');
      }
    } catch (err: any) {
      setError(mapLoginError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName || !email || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (!acceptTerms) {
      setError('Please accept the terms and conditions');
      return;
    }
    setIsLoading(true);
    try {
      const response: any = await authApi.signup(fullName, email, password);
      if (response.session?.access_token && response.session?.refresh_token) {
        let userInfo;
        if (response.user) {
          const displayName =
            response.user.user_metadata?.display_name ||
            response.user.user_metadata?.Display_name ||
            response.user.user_metadata?.full_name ||
            response.user.user_metadata?.fullName ||
            fullName;
          userInfo = {
            name: displayName || response.user.email?.split('@')[0] || '',
            email: response.user.email || email,
          };
        } else {
          userInfo = { name: fullName || email.split('@')[0] || '', email };
        }
        await login(response.session.access_token, response.session.refresh_token, userInfo);
        router.push(resolveRedirectUrl());
      } else {
        setSignupSuccess(true);
      }
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="gp-auth-main">
      <div className="gp-auth-card">
        <div className="gp-auth-mark" aria-hidden="true">
          G
        </div>
        <h1>{tab === 'signin' ? 'Welcome back' : 'Create account'}</h1>
        <p className="gp-auth-sub">
          {tab === 'signin'
            ? 'Sign in to check out faster and track your orders'
            : 'Join Gedikpascha Retail to shop and track orders'}
        </p>

        <div className="gp-auth-tabs" role="tablist" aria-label="Account">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signin'}
            className={tab === 'signin' ? 'on' : undefined}
            onClick={() => switchTab('signin')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signup'}
            className={tab === 'signup' ? 'on' : undefined}
            onClick={() => switchTab('signup')}
          >
            Create Account
          </button>
        </div>

        {signupSuccess ? (
          <div className="gp-auth-ok">
            <h2>Check your email</h2>
            <p>
              We&apos;ve sent a verification link to <b>{email}</b>. Verify your email to finish signing up.
            </p>
            <button type="button" className="gp-auth-submit" style={{ marginTop: 18 }} onClick={() => switchTab('signin')}>
              Back to Sign In
            </button>
          </div>
        ) : tab === 'signin' ? (
          <form className="gp-auth-form" onSubmit={handleSignIn} noValidate>
            {error ? <div className="gp-auth-error">{error}</div> : null}
            <div className="gp-auth-field">
              <label htmlFor="gp-auth-email">Email</label>
              <input
                id="gp-auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
            <div className="gp-auth-field">
              <label htmlFor="gp-auth-password">Password</label>
              <input
                id="gp-auth-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <div className="gp-auth-forgot">
              <Link href="/auth/forgot-password">Forgot password?</Link>
            </div>
            <button type="submit" className="gp-auth-submit" disabled={isLoading}>
              {isLoading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form className="gp-auth-form" onSubmit={handleSignUp} noValidate>
            {error ? <div className="gp-auth-error">{error}</div> : null}
            <div className="gp-auth-field">
              <label htmlFor="gp-auth-name">Full name</label>
              <input
                id="gp-auth-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                required
              />
            </div>
            <div className="gp-auth-field">
              <label htmlFor="gp-auth-email-su">Email</label>
              <input
                id="gp-auth-email-su"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
            <div className="gp-auth-field">
              <label htmlFor="gp-auth-password-su">Password</label>
              <input
                id="gp-auth-password-su"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
                minLength={8}
              />
            </div>
            <div className="gp-auth-field">
              <label htmlFor="gp-auth-confirm">Confirm password</label>
              <input
                id="gp-auth-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <label className="gp-auth-terms">
              <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
              <span>
                I agree to the <Link href="/legal/distance-sales-contract">Terms</Link> and{' '}
                <Link href="/legal/kvkk">Privacy Policy</Link>
              </span>
            </label>
            <button type="submit" className="gp-auth-submit" disabled={isLoading}>
              {isLoading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>
        )}

        {!signupSuccess ? (
          <p className="gp-auth-guest">
            Just browsing?
            <Link href="/retail">Continue as guest →</Link>
          </p>
        ) : null}
      </div>
    </main>
  );
}
