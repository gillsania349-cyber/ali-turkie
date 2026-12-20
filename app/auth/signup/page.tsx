'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { authApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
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
  IconUser,
  OtpInput,
  PasswordField,
  PasswordStrength,
  SocialAuthButtons,
  authHomeFromRedirect,
} from '@/components/auth/AuthUi';

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const ui = useUi();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [otp, setOtp] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.fullName || !formData.email || !formData.password || !formData.confirmPassword) {
      setError(ui('Please fill in all fields.', 'Lütfen tüm alanları doldurun.'));
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError(ui('Passwords do not match.', 'Şifreler eşleşmiyor.'));
      return;
    }

    if (formData.password.length < 8) {
      setError(ui('Password must be at least 8 characters long.', 'Şifre en az 8 karakter olmalıdır.'));
      return;
    }

    if (!acceptTerms) {
      setError(ui('Please accept the Terms of Use and Privacy Policy.', 'Lütfen Kullanım Koşulları ve Gizlilik Politikasını kabul edin.'));
      return;
    }

    setIsLoading(true);

    try {
      const response: any = await authApi.signup(
        formData.fullName,
        formData.email,
        formData.password
      );
      
      if (response.session?.access_token && response.session?.refresh_token) {
        // Extract user info from response
        let userInfo;
        if (response.user) {
          // Check various possible locations for display name
          const displayName = response.user.user_metadata?.display_name 
            || response.user.user_metadata?.Display_name 
            || response.user.user_metadata?.full_name 
            || response.user.user_metadata?.fullName
            || formData.fullName;
          
          userInfo = {
            name: displayName || response.user.email?.split('@')[0] || '',
            email: response.user.email || formData.email
          };
        } else {
          userInfo = {
            name: formData.fullName || formData.email.split('@')[0] || '',
            email: formData.email
          };
        }

        // Use global auth context login
        await login(
          response.session.access_token,
          response.session.refresh_token,
          userInfo
        );
        
        const redirectUrl = searchParams.get('redirect') || authHomeFromRedirect(searchParams.get('redirect'));
        router.push(redirectUrl);
      } else if (response.otpRequired) {
        setAwaitingOtp(true);
      } else {
        setError(response.message || 'Enter the 6-digit code sent to your email.');
        setAwaitingOtp(true);
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialSignup = async (provider: 'google' | 'facebook') => {
    try {
      // Store redirect URL for OAuth callback
      const redirectUrl = searchParams.get('redirect');
      if (redirectUrl) {
        sessionStorage.setItem('oauth_redirect', redirectUrl);
      }
      
      const response: any = provider === 'google' 
        ? await authApi.getGoogleAuthUrl()
        : await authApi.getFacebookAuthUrl();
      
      if (response.url) {
        window.location.href = response.url;
      }
    } catch (err: any) {
      setError(err.message || `Failed to initiate ${provider} signup`);
    }
  };

  const verifyOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setInfo('');
    if (!/^\d{6}$/.test(otp)) {
      setError(ui('Enter the 6-digit code from your email.', 'E-postanızdaki 6 haneli kodu girin.'));
      return;
    }
    setIsLoading(true);
    try {
      const response: any = await authApi.verifyEmail(formData.email, otp);
      const token = response.session?.access_token;
      const refresh = response.session?.refresh_token;
      if (!token || !refresh) throw new Error('Verification did not sign you in.');
      await login(token, refresh, {
        name: formData.fullName || formData.email.split('@')[0],
        email: formData.email,
      });
      router.push(searchParams.get('redirect') || authHomeFromRedirect(searchParams.get('redirect')));
    } catch (err: any) {
      setError(err.message || 'That code could not be verified.');
    } finally {
      setIsLoading(false);
    }
  };

  const resendCode = async () => {
    setError('');
    setInfo('');
    try {
      await authApi.resendOtp(formData.email, 'signup');
      setInfo(ui('A new code is on its way.', 'Yeni kod gönderildi.'));
    } catch (err: any) {
      setError(err.message || 'Could not send a new code.');
    }
  };

  const sellerNotice = (searchParams.get('redirect') || '').includes('/brands/register') ? (
    <AuthAlert tone="info">
      {ui(
        'Create an account first. We will email a 6-digit code, and you are signed in as soon as you submit it.',
        'Önce bir hesap oluşturun. 6 haneli bir kod e-postalayacağız; kodu girdiğiniz anda giriş yapmış olursunuz.',
      )}
    </AuthAlert>
  ) : null;

  const redirectParam = searchParams.get('redirect');
  const homeHref = authHomeFromRedirect(redirectParam);
  const loginHref = redirectParam
    ? `/auth/login?redirect=${encodeURIComponent(redirectParam)}`
    : '/auth/login';

  return (
    <AuthShell
      homeHref={homeHref}
      title={awaitingOtp ? ui('Verify your email', 'E-postanızı doğrulayın') : ui('Create your account', 'Hesabınızı oluşturun')}
      subtitle={
        awaitingOtp
          ? ui('One last step — enter the code we emailed you.', 'Son adım — size gönderdiğimiz kodu girin.')
          : ui('Join in a minute. Buy wholesale, shop retail and sell your own products.', 'Bir dakikada katılın. Toptan alın, perakende alışveriş yapın ve kendi ürünlerinizi satın.')
      }
      notice={sellerNotice}
      footer={
        <>
          {ui('Already have an account?', 'Zaten hesabınız var mı?')}{' '}
          <Link href={loginHref}>{ui('Sign in', 'Giriş yapın')}</Link>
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
              {ui('We sent a 6-digit code to', 'Şu adrese 6 haneli bir kod gönderdik:')} <b>{formData.email}</b>.{' '}
              {ui('Submitting it signs you in.', 'Kodu girdiğinizde giriş yapılır.')}
            </p>
          </div>
          {error && <AuthAlert>{error}</AuthAlert>}
          {info && <AuthAlert tone="success">{info}</AuthAlert>}
          <OtpInput value={otp} onChange={setOtp} />
          <AuthSubmit loading={isLoading} loadingLabel={ui('Checking...', 'Kontrol ediliyor...')}>
            {ui('Verify and sign in', 'Doğrula ve giriş yap')}
          </AuthSubmit>
          <button type="button" className="auth-ghost" onClick={resendCode}>
            {ui("Didn't get it? Resend code", 'Kod gelmedi mi? Tekrar gönder')}
          </button>
        </form>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            {error && <AuthAlert>{error}</AuthAlert>}
            <AuthField
              id="fullName"
              name="fullName"
              type="text"
              label={ui('Full name', 'Ad soyad')}
              icon={<IconUser />}
              autoComplete="name"
              value={formData.fullName}
              onChange={handleChange}
              placeholder={ui('e.g. Ayşe Yılmaz', 'örn. Ayşe Yılmaz')}
              required
            />
            <AuthField
              id="email"
              name="email"
              type="email"
              label={ui('Email address', 'E-posta adresi')}
              icon={<IconMail />}
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@company.com"
              required
            />
            <PasswordField
              id="password"
              name="password"
              label={ui('Password', 'Şifre')}
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
              placeholder={ui('At least 8 characters', 'En az 8 karakter')}
              minLength={8}
              required
            />
            <PasswordStrength value={formData.password} />
            <PasswordField
              id="confirmPassword"
              name="confirmPassword"
              label={ui('Confirm password', 'Şifre tekrar')}
              autoComplete="new-password"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder={ui('Repeat your password', 'Şifrenizi tekrar girin')}
              minLength={8}
              required
              hint={
                formData.confirmPassword && formData.confirmPassword !== formData.password
                  ? ui('Passwords do not match yet.', 'Şifreler henüz eşleşmiyor.')
                  : undefined
              }
            />
            <label className="auth-check" htmlFor="acceptTerms">
              <input
                id="acceptTerms"
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
              />
              <span>
                {ui('I agree to the', 'Şunları kabul ediyorum:')}{' '}
                <Link href="/legal/terms">{ui('Terms of Use', 'Kullanım Koşulları')}</Link>{' '}
                {ui('and', 've')}{' '}
                <Link href="/legal/privacy">{ui('Privacy Policy', 'Gizlilik Politikası')}</Link>
              </span>
            </label>
            <AuthSubmit loading={isLoading} loadingLabel={ui('Creating account...', 'Hesap oluşturuluyor...')}>
              {ui('Create account', 'Hesap oluştur')}
            </AuthSubmit>
          </form>

          <AuthDivider>{ui('or sign up with', 'veya şununla kayıt ol')}</AuthDivider>
          <SocialAuthButtons onSelect={handleSocialSignup} disabled={isLoading} />
        </>
      )}
    </AuthShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<AuthFallback />}>
      <SignupContent />
    </Suspense>
  );
}
