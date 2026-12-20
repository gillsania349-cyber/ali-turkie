'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { authApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { sanitizeRedirectPath } from '@/lib/social/auth-redirect';
import { useUi } from '@/components/i18n/UiText';
import {
  AuthAlert,
  AuthDivider,
  AuthFallback,
  AuthField,
  AuthShell,
  AuthStateIcon,
  AuthSubmit,
  IconMail,
  OtpInput,
  PasswordField,
  SocialAuthButtons,
  authHomeFromRedirect,
} from '@/components/auth/AuthUi';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const ui = useUi();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [otp, setOtp] = useState('');

  const resolveRedirectUrl = () => {
    const rawRedirect = searchParams.get('redirect');
    const fallback = authHomeFromRedirect(rawRedirect);
    return sanitizeRedirectPath(rawRedirect, fallback);
  };

  const homeHref = authHomeFromRedirect(searchParams.get('redirect'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Basic validation
    if (!email || !password) {
      setError(ui('Please enter your email and password.', 'Lütfen e-posta ve şifrenizi girin.'));
      setIsLoading(false);
      return;
    }

    try {
      const response: any = await authApi.login(email, password);
      
      if (response.access_token && response.refresh_token) {
        // Extract user info from response
        let userInfo;
        if (response.user) {
          // Check various possible locations for display name
          const displayName = response.user.user_metadata?.display_name 
            || response.user.user_metadata?.Display_name 
            || response.user.user_metadata?.full_name 
            || response.user.user_metadata?.fullName;
          
          userInfo = {
            name: displayName || response.user.email?.split('@')[0] || '',
            email: response.user.email || ''
          };
        } else {
          userInfo = {
            name: email.split('@')[0] || '',
            email: email
          };
        }

        // Use global auth context login
        await login(response.access_token, response.refresh_token, userInfo);
        
        // Redirect to specified URL or home page
        const redirectUrl = resolveRedirectUrl();
        router.push(redirectUrl);
      } else if (response.otpRequired) {
        setAwaitingOtp(true);
      } else {
        setError('Login failed. Please try again.');
      }
    } catch (err: any) {
      // Map error messages to user-friendly text
      const rawMsg = (err.message || '').toLowerCase();
      
      if (rawMsg.includes('network') || rawMsg.includes('backend server') || rawMsg.includes('econnrefused')) {
        setError('Unable to connect to the server. Please check your internet connection and try again.');
      } else if (rawMsg.includes('incorrect email or password') || rawMsg.includes('invalid login') || rawMsg.includes('invalid email or password')) {
        setError('Incorrect email or password. Please check your credentials and try again.');
      } else if (rawMsg.includes('email not confirmed') || rawMsg.includes('not been verified')) {
        setError('Your email has not been verified yet. Please check your inbox for a verification link.');
      } else if (rawMsg.includes('too many') || rawMsg.includes('rate limit')) {
        setError('Too many login attempts. Please wait a moment and try again.');
      } else if (rawMsg.includes('suspended') || rawMsg.includes('banned')) {
        setError('Your account has been suspended. Please contact support.');
      } else if (rawMsg.includes('no account') || rawMsg.includes('user not found') || rawMsg.includes('sign up first')) {
        setError('No account found with this email. Please sign up first.');
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    try {
      // Store redirect URL for OAuth callback
      const redirectUrl = resolveRedirectUrl();
      sessionStorage.setItem('oauth_redirect', redirectUrl);
      
      const response: any = provider === 'google' 
        ? await authApi.getGoogleAuthUrl()
        : await authApi.getFacebookAuthUrl();
      
      if (response.url) {
        window.location.href = response.url;
      }
    } catch (err: any) {
      setError(err.message || `Failed to initiate ${provider} login`);
    }
  };

  const verifyOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otp)) {
      setError(ui('Enter the 6-digit code from your email.', 'E-postanızdaki 6 haneli kodu girin.'));
      return;
    }
    setIsLoading(true);
    try {
      const response: any = await authApi.verifyEmail(email, otp);
      const token = response.session?.access_token;
      const refresh = response.session?.refresh_token;
      if (!token || !refresh) throw new Error('Verification did not sign you in.');
      await login(token, refresh, { name: email.split('@')[0], email });
      router.push(resolveRedirectUrl());
    } catch (err: any) {
      setError(err.message || 'That code could not be verified.');
    } finally {
      setIsLoading(false);
    }
  };

  const sellerNotice = (searchParams.get('redirect') || '').includes('/brands/register') ? (
    <AuthAlert tone="info">
      {ui(
        'Sign in to open the seller form. If you do not have an account yet, create one first.',
        'Satıcı formunu açmak için giriş yapın. Hesabınız yoksa önce kayıt olun.',
      )}
    </AuthAlert>
  ) : null;

  const signupHref = searchParams.get('redirect')
    ? `/auth/signup?redirect=${encodeURIComponent(searchParams.get('redirect') as string)}`
    : '/auth/signup';

  return (
    <AuthShell
      homeHref={homeHref}
      title={awaitingOtp ? ui('Check your email', 'E-postanızı kontrol edin') : ui('Welcome back', 'Tekrar hoş geldiniz')}
      subtitle={
        awaitingOtp
          ? ui('Enter the verification code to finish signing in.', 'Girişi tamamlamak için doğrulama kodunu girin.')
          : ui('Sign in to manage orders, favourites and your store.', 'Siparişlerinizi, favorilerinizi ve mağazanızı yönetmek için giriş yapın.')
      }
      notice={sellerNotice}
      footer={
        <>
          {ui("Don't have an account?", 'Hesabınız yok mu?')}{' '}
          <Link href={signupHref}>{ui('Create one', 'Hemen kayıt olun')}</Link>
        </>
      }
    >
      {awaitingOtp ? (
        <form className="auth-form" onSubmit={verifyOtp}>
          <div className="auth-center">
            <AuthStateIcon>
              <IconMail />
            </AuthStateIcon>
            <p>
              {ui('We sent a 6-digit code to', 'Şu adrese 6 haneli bir kod gönderdik:')} <b>{email}</b>
            </p>
          </div>
          {error && <AuthAlert>{error}</AuthAlert>}
          <OtpInput value={otp} onChange={setOtp} />
          <AuthSubmit loading={isLoading} loadingLabel={ui('Checking...', 'Kontrol ediliyor...')}>
            {ui('Verify and sign in', 'Doğrula ve giriş yap')}
          </AuthSubmit>
          <button
            type="button"
            className="auth-ghost"
            onClick={() => {
              setAwaitingOtp(false);
              setOtp('');
              setError('');
            }}
          >
            {ui('Use a different email', 'Farklı bir e-posta kullan')}
          </button>
        </form>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            {error && <AuthAlert>{error}</AuthAlert>}
            <AuthField
              id="email"
              type="email"
              label={ui('Email address', 'E-posta adresi')}
              icon={<IconMail />}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
            />
            <PasswordField
              id="password"
              label={ui('Password', 'Şifre')}
              labelAside={
                <Link
                  href={
                    searchParams.get('redirect')
                      ? `/auth/forgot-password?redirect=${encodeURIComponent(searchParams.get('redirect') as string)}`
                      : '/auth/forgot-password'
                  }
                  className="auth-link"
                >
                  {ui('Forgot password?', 'Şifremi unuttum')}
                </Link>
              }
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={ui('Enter your password', 'Şifrenizi girin')}
              required
            />
            <AuthSubmit loading={isLoading} loadingLabel={ui('Signing in...', 'Giriş yapılıyor...')}>
              {ui('Sign in', 'Giriş yap')}
            </AuthSubmit>
          </form>

          <AuthDivider>{ui('or continue with', 'veya şununla devam et')}</AuthDivider>
          <SocialAuthButtons onSelect={handleSocialLogin} disabled={isLoading} />
        </>
      )}
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthFallback />}>
      <LoginContent />
    </Suspense>
  );
}
