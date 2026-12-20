'use client';

import Link from 'next/link';
import { useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { useUi } from '@/components/i18n/UiText';

/* ── Layout ─────────────────────────────────────────────────────────────── */

export function authHomeFromRedirect(redirect: string | null | undefined): string {
  const path = (redirect || '').trim();
  if (path.startsWith('/retail')) return '/retail';
  if (path.startsWith('/wholesale')) return '/wholesale';
  if (path.startsWith('/social')) return '/social';
  return '/';
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  notice,
  homeHref = '/',
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  notice?: ReactNode;
  homeHref?: string;
}) {
  const ui = useUi();
  const year = new Date().getFullYear();
  const backHref = homeHref || '/';
  const backLabel =
    backHref.startsWith('/retail')
      ? ui('Back to retail', 'Perakendeye dön')
      : backHref.startsWith('/wholesale')
        ? ui('Back to wholesale', 'Toptana dön')
        : backHref.startsWith('/social')
          ? ui('Back to social', 'Sosyale dön')
          : ui('Back to store', 'Mağazaya dön');

  return (
    <div className="auth-root">
      <aside className="auth-aside">
        <div className="auth-aside-glow" />
        <Link href={backHref} className="auth-logo auth-logo--light">
          Gedik<span>paşa</span>
        </Link>

        <div className="auth-aside-body">
          <span className="auth-aside-tag">
            <IconShield />
            {ui('Verified sellers · Secure payments', 'Doğrulanmış satıcılar · Güvenli ödeme')}
          </span>
          <h2>
            {ui('One account for', 'Tek hesapla')}{' '}
            <em>{ui('wholesale, retail & social', 'toptan, perakende ve sosyal')}</em>{' '}
            {ui('shopping.', 'alışveriş.')}
          </h2>
          <p>
            {ui(
              'Buy from verified suppliers at wholesale prices, shop retail brands and discover products from the community — all with a single sign-in.',
              'Doğrulanmış tedarikçilerden toptan fiyatlarla alın, perakende markaları keşfedin ve topluluğun ürünlerini görün — hepsi tek girişle.',
            )}
          </p>

          <ul className="auth-aside-points">
            <li>
              <span><IconBox /></span>
              <div>
                <b>{ui('Wholesale', 'Toptan')}</b>
                {ui('Flexible MOQ or fixed packs with tiered pricing', 'Esnek MOQ veya kademeli fiyatlı sabit koli')}
              </div>
            </li>
            <li>
              <span><IconBag /></span>
              <div>
                <b>{ui('Retail', 'Perakende')}</b>
                {ui('Brand stores with secure checkout', 'Güvenli ödemeli marka mağazaları')}
              </div>
            </li>
            <li>
              <span><IconSpark /></span>
              <div>
                <b>{ui('Social', 'Sosyal')}</b>
                {ui('Reels, live shopping and exchange listings', 'Reels, canlı alışveriş ve takas ilanları')}
              </div>
            </li>
          </ul>
        </div>

        <div className="auth-aside-foot">
          <div className="auth-aside-badges">
            <span><IconLock /> {ui('SSL secured', 'SSL korumalı')}</span>
            <span><IconShield /> {ui('KVKK compliant', 'KVKK uyumlu')}</span>
            <span><IconCard /> {ui('3D Secure payments', '3D Secure ödeme')}</span>
          </div>
          <small>© {year} Gedikpaşa</small>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-topbar">
          <Link href={backHref} className="auth-logo auth-logo--dark lg:invisible">
            Gedik<span>paşa</span>
          </Link>
          <Link href={backHref} className="auth-back">
            <IconArrowLeft />
            {backLabel}
          </Link>
        </div>

        <div className="auth-panel">
          <header className="auth-head">
            <h1>{title}</h1>
            {subtitle ? <p>{subtitle}</p> : null}
          </header>
          {notice}
          <div className="auth-card">{children}</div>
          {footer ? <div className="auth-foot">{footer}</div> : null}
        </div>

        <nav className="auth-legal">
          <Link href="/legal/terms">{ui('Terms', 'Kullanım koşulları')}</Link>
          <Link href="/legal/privacy">{ui('Privacy', 'Gizlilik')}</Link>
          <Link href="/legal/kvkk">KVKK</Link>
          <Link href="/legal/contact">{ui('Contact', 'İletişim')}</Link>
        </nav>
      </main>
    </div>
  );
}

/* ── Form pieces ────────────────────────────────────────────────────────── */

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
  trailing?: ReactNode;
  labelAside?: ReactNode;
};

export function AuthField({ label, icon, hint, trailing, labelAside, id, className, ...input }: FieldProps) {
  return (
    <div className="auth-field">
      <div className="auth-label-row">
        <label htmlFor={id}>{label}</label>
        {labelAside}
      </div>
      <div className={`auth-input${icon ? ' has-icon' : ''}${trailing ? ' has-trailing' : ''}`}>
        {icon ? <span className="auth-input-icon">{icon}</span> : null}
        <input id={id} className={className} {...input} />
        {trailing}
      </div>
      {hint ? <p className="auth-hint">{hint}</p> : null}
    </div>
  );
}

export function PasswordField(props: Omit<FieldProps, 'type' | 'trailing' | 'icon'>) {
  const ui = useUi();
  const [visible, setVisible] = useState(false);
  return (
    <AuthField
      {...props}
      type={visible ? 'text' : 'password'}
      icon={<IconLock />}
      trailing={
        <button
          type="button"
          className="auth-input-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? ui('Hide password', 'Şifreyi gizle') : ui('Show password', 'Şifreyi göster')}
        >
          {visible ? <IconEyeOff /> : <IconEye />}
        </button>
      }
    />
  );
}

export function PasswordStrength({ value }: { value: string }) {
  const ui = useUi();
  if (!value) return null;
  const score =
    (value.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(value) && /[a-z]/.test(value) ? 1 : 0) +
    (/\d/.test(value) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(value) || value.length >= 12 ? 1 : 0);
  const labels = [
    ui('Too short', 'Çok kısa'),
    ui('Weak', 'Zayıf'),
    ui('Fair', 'Orta'),
    ui('Good', 'İyi'),
    ui('Strong', 'Güçlü'),
  ];
  return (
    <div className={`auth-strength s-${score}`} aria-live="polite">
      <div className="auth-strength-bars">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={i <= score ? 'on' : ''} />
        ))}
      </div>
      <small>{labels[score]}</small>
    </div>
  );
}

export function AuthAlert({ tone = 'error', children }: { tone?: 'error' | 'info' | 'success'; children: ReactNode }) {
  return (
    <div className={`auth-alert auth-alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {tone === 'success' ? <IconCheck /> : tone === 'info' ? <IconInfo /> : <IconAlert />}
      <div>{children}</div>
    </div>
  );
}

export function AuthSubmit({
  loading,
  loadingLabel,
  children,
  disabled,
}: {
  loading?: boolean;
  loadingLabel: ReactNode;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button type="submit" disabled={loading || disabled} className="auth-submit">
      {loading ? (
        <>
          <span className="auth-spinner" aria-hidden="true" />
          {loadingLabel}
        </>
      ) : (
        <>
          {children}
          <IconArrowRight />
        </>
      )}
    </button>
  );
}

export function AuthDivider({ children }: { children: ReactNode }) {
  return (
    <div className="auth-divider">
      <span>{children}</span>
    </div>
  );
}

export function SocialAuthButtons({
  onSelect,
  disabled,
}: {
  onSelect: (provider: 'google' | 'facebook') => void;
  disabled?: boolean;
}) {
  return (
    <div className="auth-social">
      <button type="button" onClick={() => onSelect('google')} disabled={disabled}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
        Google
      </button>
      <button type="button" onClick={() => onSelect('facebook')} disabled={disabled}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#1877F2" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
        Facebook
      </button>
    </div>
  );
}

/** Six single-digit boxes backed by one string value. Supports paste and backspace navigation. */
export function OtpInput({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');

  const setAt = (index: number, digit: string) => {
    const next = digits.slice();
    next[index] = digit;
    onChange(next.join('').slice(0, 6));
  };

  return (
    <div className="auth-otp">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${index + 1}`}
          maxLength={1}
          value={digit}
          onChange={(event) => {
            const d = event.target.value.replace(/\D/g, '').slice(-1);
            setAt(index, d);
            if (d && index < 5) refs.current[index + 1]?.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Backspace' && !digit && index > 0) refs.current[index - 1]?.focus();
          }}
          onPaste={(event) => {
            const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
            if (!pasted) return;
            event.preventDefault();
            onChange(pasted);
            refs.current[Math.min(pasted.length, 5)]?.focus();
          }}
        />
      ))}
    </div>
  );
}

export function AuthStateIcon({ tone = 'brand', children }: { tone?: 'brand' | 'success'; children: ReactNode }) {
  return <div className={`auth-state-icon auth-state-icon--${tone}`}>{children}</div>;
}

/* ── Icons ──────────────────────────────────────────────────────────────── */

const svg = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  viewBox: '0 0 24 24',
  'aria-hidden': true,
};

export const IconMail = () => (
  <svg {...svg}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></svg>
);
export const IconUser = () => (
  <svg {...svg}><circle cx="12" cy="8" r="4" /><path d="M4 20a8 8 0 0 1 16 0" /></svg>
);
export const IconLock = () => (
  <svg {...svg}><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
);
export const IconEye = () => (
  <svg {...svg}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></svg>
);
export const IconEyeOff = () => (
  <svg {...svg}><path d="M3 3l18 18" /><path d="M10.6 5.6A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.2 3.9M6.4 6.9C3.9 8.6 2.5 12 2.5 12S6 18.5 12 18.5c1.5 0 2.9-.4 4.1-1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
);
export const IconArrowRight = () => (
  <svg {...svg}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconArrowLeft = () => (
  <svg {...svg}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
export const IconAlert = () => (
  <svg {...svg}><circle cx="12" cy="12" r="9" /><path d="M12 8v4.5M12 16h.01" /></svg>
);
export const IconInfo = () => (
  <svg {...svg}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
);
export const IconCheck = () => (
  <svg {...svg}><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.6 2.5L16 9.5" /></svg>
);
export const IconShield = () => (
  <svg {...svg}><path d="M12 3 5 6v5.5c0 4.3 3 8 7 9.5 4-1.5 7-5.2 7-9.5V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></svg>
);
export const IconKey = () => (
  <svg {...svg}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l3 3M15 8l2 2" /></svg>
);
const IconBox = () => (
  <svg {...svg}><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" /><path d="m3 8 9 5 9-5M12 13v8" /></svg>
);
const IconBag = () => (
  <svg {...svg}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
);
const IconSpark = () => (
  <svg {...svg}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></svg>
);
const IconCard = () => (
  <svg {...svg}><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h3" /></svg>
);

export function AuthFallback() {
  return (
    <div className="auth-root" style={{ placeItems: 'center' }}>
      <span className="auth-spinner" style={{ borderColor: '#e3e3e3', borderTopColor: '#1a1a1f', width: 36, height: 36 }} />
    </div>
  );
}
