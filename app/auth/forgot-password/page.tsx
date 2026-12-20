'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { authApi } from '@/lib/api';
import { useUi } from '@/components/i18n/UiText';
import {
  AuthAlert,
  AuthFallback,
  AuthField,
  AuthShell,
  AuthStateIcon,
  AuthSubmit,
  IconCheck,
  IconKey,
  IconMail,
  OtpInput,
  PasswordField,
  PasswordStrength,
  authHomeFromRedirect,
} from '@/components/auth/AuthUi';

function ForgotPasswordContent() {
  const ui = useUi();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const homeHref = authHomeFromRedirect(redirectParam);
  const loginHref = redirectParam
    ? `/auth/login?redirect=${encodeURIComponent(redirectParam)}`
    : '/auth/login';
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError(ui('Please enter your email address.', 'Lütfen e-posta adresinizi girin.'));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError(ui('Please enter a valid email address.', 'Lütfen geçerli bir e-posta adresi girin.'));
      return;
    }

    setIsLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setInfo('');
    if (!/^\d{6}$/.test(code)) {
      setError(ui('Enter the 6-digit code from your email.', 'E-postanızdaki 6 haneli kodu girin.'));
      return;
    }
    if (password.length < 8) {
      setError(ui('Password must be at least 8 characters long.', 'Şifre en az 8 karakter olmalıdır.'));
      return;
    }
    if (password !== confirmPassword) {
      setError(ui('Passwords do not match.', 'Şifreler eşleşmiyor.'));
      return;
    }
    setIsLoading(true);
    try {
      await authApi.resetPassword(email, code, password);
      setDone(true);
    } catch (err: any) {
      setError(err.message || 'Could not reset the password.');
    } finally {
      setIsLoading(false);
    }
  };

  const resendCode = async () => {
    setError('');
    setInfo('');
    try {
      await authApi.resendOtp(email, 'reset');
      setInfo(ui('A new code is on its way.', 'Yeni kod gönderildi.'));
    } catch (err: any) {
      setError(err.message || 'Could not send a new code.');
    }
  };

  const title = done
    ? ui('Password updated', 'Şifre güncellendi')
    : sent
    ? ui('Set a new password', 'Yeni şifre belirleyin')
    : ui('Forgot your password?', 'Şifrenizi mi unuttunuz?');

  const subtitle = done
    ? ui('You can now sign in with your new password.', 'Artık yeni şifrenizle giriş yapabilirsiniz.')
    : sent
    ? ui('Enter the 6-digit code and choose a new password.', '6 haneli kodu girin ve yeni şifrenizi belirleyin.')
    : ui("No problem. Enter your email and we'll send you a 6-digit reset code.", 'Sorun değil. E-postanızı girin, size 6 haneli bir sıfırlama kodu gönderelim.');

  return (
    <AuthShell
      homeHref={homeHref}
      title={title}
      subtitle={subtitle}
      footer={
        done ? null : (
          <>
            {ui('Remembered it?', 'Hatırladınız mı?')}{' '}
            <Link href={loginHref}>{ui('Back to sign in', 'Girişe dön')}</Link>
          </>
        )
      }
    >
      {done ? (
        <div className="auth-form auth-center">
          <AuthStateIcon tone="success">
            <IconCheck />
          </AuthStateIcon>
          <h3>{ui('All set!', 'Hazırsınız!')}</h3>
          <p>{ui('Your password was changed successfully.', 'Şifreniz başarıyla değiştirildi.')}</p>
          <Link href={loginHref} className="auth-submit">
            {ui('Go to sign in', 'Giriş sayfasına git')}
          </Link>
        </div>
      ) : sent ? (
        <form className="auth-form" onSubmit={handleReset} noValidate>
          <div className="auth-center">
            <AuthStateIcon>
              <IconMail />
            </AuthStateIcon>
            <p>
              {ui('We sent a 6-digit code to', 'Şu adrese 6 haneli bir kod gönderdik:')} <b>{email}</b>
            </p>
          </div>
          {error && <AuthAlert>{error}</AuthAlert>}
          {info && <AuthAlert tone="success">{info}</AuthAlert>}
          <OtpInput value={code} onChange={setCode} />
          <PasswordField
            id="new-password"
            label={ui('New password', 'Yeni şifre')}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={ui('At least 8 characters', 'En az 8 karakter')}
          />
          <PasswordStrength value={password} />
          <PasswordField
            id="confirm-password"
            label={ui('Confirm new password', 'Yeni şifre tekrar')}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder={ui('Repeat your new password', 'Yeni şifrenizi tekrar girin')}
          />
          <AuthSubmit loading={isLoading} loadingLabel={ui('Updating...', 'Güncelleniyor...')}>
            {ui('Reset password', 'Şifreyi sıfırla')}
          </AuthSubmit>
          <button type="button" className="auth-ghost" onClick={resendCode}>
            {ui("Didn't get it? Resend code", 'Kod gelmedi mi? Tekrar gönder')}
          </button>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="auth-center">
            <AuthStateIcon>
              <IconKey />
            </AuthStateIcon>
          </div>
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
            hint={ui('Use the email you registered with.', 'Kayıt olduğunuz e-postayı kullanın.')}
            required
          />
          <AuthSubmit loading={isLoading} loadingLabel={ui('Sending...', 'Gönderiliyor...')}>
            {ui('Send reset code', 'Sıfırlama kodu gönder')}
          </AuthSubmit>
        </form>
      )}
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<AuthFallback />}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
