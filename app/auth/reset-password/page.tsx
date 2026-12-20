'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import { useUi } from '@/components/i18n/UiText';
import {
  AuthAlert,
  AuthFallback,
  AuthShell,
  AuthStateIcon,
  AuthSubmit,
  IconCheck,
  PasswordField,
  PasswordStrength,
} from '@/components/auth/AuthUi';

function ResetPasswordContent() {
  const router = useRouter();
  const ui = useUi();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [token, setToken] = useState('');

  useEffect(() => {
    // Get tokens from URL hash (Supabase sends both access_token and refresh_token)
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = hashParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token');
    
    if (accessToken) {
      // Store both tokens temporarily for the reset
      if (refreshToken) {
        localStorage.setItem('temp_reset_refresh_token', refreshToken);
      }
      setToken(accessToken);
    } else {
      setError('Invalid or missing reset token. Please request a new password reset.');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!password || !confirmPassword) {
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

    if (!token) {
      setError('Invalid reset token');
      return;
    }

    setIsLoading(true);

    try {
      // Get refresh token if available
      const refreshToken = localStorage.getItem('temp_reset_refresh_token');
      
      // Send token in Authorization header
      const response: any = await authApi.resetPassword(token, password, refreshToken || '');
      setSuccess(true);
      
      // Clean up temp token
      localStorage.removeItem('temp_reset_refresh_token');
      
      // Redirect to login after a delay
      setTimeout(() => {
        router.push('/auth/login');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to reset password. Please try again.');
      localStorage.removeItem('temp_reset_refresh_token');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title={success ? ui('Password updated', 'Şifre güncellendi') : ui('Choose a new password', 'Yeni şifre belirleyin')}
      subtitle={
        success
          ? ui('Redirecting you to sign in...', 'Giriş sayfasına yönlendiriliyorsunuz...')
          : ui('Pick a strong password you have not used before.', 'Daha önce kullanmadığınız güçlü bir şifre seçin.')
      }
      footer={
        success ? null : (
          <Link href="/auth/login">{ui('Back to sign in', 'Girişe dön')}</Link>
        )
      }
    >
      {success ? (
        <div className="auth-center">
          <AuthStateIcon tone="success">
            <IconCheck />
          </AuthStateIcon>
          <h3>{ui('Password reset successful', 'Şifre başarıyla sıfırlandı')}</h3>
          <p>{ui('You can sign in with your new password.', 'Yeni şifrenizle giriş yapabilirsiniz.')}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          {error && <AuthAlert>{error}</AuthAlert>}
          <PasswordField
            id="password"
            label={ui('New password', 'Yeni şifre')}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={ui('At least 8 characters', 'En az 8 karakter')}
            minLength={8}
            required
          />
          <PasswordStrength value={password} />
          <PasswordField
            id="confirmPassword"
            label={ui('Confirm new password', 'Yeni şifre tekrar')}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={ui('Repeat your new password', 'Yeni şifrenizi tekrar girin')}
            minLength={8}
            required
          />
          <AuthSubmit
            loading={isLoading}
            disabled={!token}
            loadingLabel={ui('Resetting password...', 'Şifre sıfırlanıyor...')}
          >
            {ui('Reset password', 'Şifreyi sıfırla')}
          </AuthSubmit>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthFallback />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
