'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WsIcon from '@/components/wholesale/WsIcon';
import { useUi } from '@/components/i18n/UiText';
import { useAuth } from '@/contexts/AuthContext';
import { accountApi, brandApi, retailBrandApi, type CheckoutDetails } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

const EMPTY: CheckoutDetails = {
  fullName: '',
  email: '',
  phone: '',
  companyName: '',
  taxNumber: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'Turkey',
};

type Field = keyof Omit<CheckoutDetails, 'updatedAt'>;
type Tab = 'details' | 'applications';

type AppBrand = {
  id?: string;
  status?: string;
  displayName?: string;
  brandName?: string;
  rejectionReason?: string | null;
  logoUrl?: string;
  coverImageUrl?: string;
  companyName?: string;
  categoryName?: string;
  createdAt?: string;
  updatedAt?: string;
  message?: string;
};

function StatusBadge({ status, ui }: { status?: string; ui: (en: string, tr: string) => string }) {
  const s = (status || 'none').toLowerCase();
  const map: Record<string, { cls: string; label: string }> = {
    pending: { cls: 'is-wait', label: ui('Pending', 'Beklemede') },
    approved: { cls: 'is-ok', label: ui('Approved', 'Onaylandı') },
    rejected: { cls: 'is-bad', label: ui('Rejected', 'Reddedildi') },
    none: { cls: 'is-muted', label: ui('Not applied', 'Başvurulmadı') },
  };
  const item = map[s] || map.none;
  return <span className={`ws-app-badge ${item.cls}`}>{item.label}</span>;
}

function ApplicationCard({
  title,
  brand,
  applyHref,
  dashboardHref,
  ui,
}: {
  title: string;
  brand: AppBrand | null;
  applyHref: string;
  dashboardHref: string;
  ui: (en: string, tr: string) => string;
}) {
  const status = brand?.status;
  const hasApp = Boolean(status);
  const storeName = hasApp
    ? brand?.displayName || brand?.brandName || ui('Your store', 'Mağazanız')
    : ui('No application yet', 'Henüz başvuru yok');
  const initial = (brand?.displayName || brand?.brandName || title).charAt(0).toUpperCase();

  return (
    <article className="ws-app-card">
      <header className="ws-app-card-head">
        <div className="ws-app-type">
          <span className="ws-app-type-label">{title}</span>
          <StatusBadge status={status} ui={ui} />
        </div>
      </header>

      <div className="ws-app-body">
        <div className="ws-app-identity">
          <div className="ws-app-avatar" aria-hidden="true">
            {brand?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logoUrl} alt="" />
            ) : (
              <span>{initial}</span>
            )}
          </div>
          <div className="ws-app-identity-text min-w-0 flex-1">
            <p className="ws-app-store">{storeName}</p>
            {brand?.brandName ? <p className="ws-app-handle">gedikpasa.com/{brand.brandName}</p> : null}
          </div>
          {status === 'approved' ? (
            <Link
              href={`${dashboardHref}/settings`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#0F172A]"
            >
              <WsIcon name="tune" className="h-4 w-4" />
              {ui('Edit profile', 'Profili düzenle')}
            </Link>
          ) : null}
        </div>

        {hasApp ? (
          <dl className="ws-app-facts">
            <div>
              <dt>{ui('Company', 'Firma')}</dt>
              <dd>{brand?.companyName || '—'}</dd>
            </div>
            <div>
              <dt>{ui('Categories', 'Kategoriler')}</dt>
              <dd>{brand?.categoryName || '—'}</dd>
            </div>
            <div>
              <dt>{ui('Banner', 'Afiş')}</dt>
              <dd>{brand?.coverImageUrl ? ui('Uploaded', 'Yüklendi') : ui('Not uploaded', 'Yüklenmedi')}</dd>
            </div>
            <div>
              <dt>{ui('Logo', 'Logo')}</dt>
              <dd>{brand?.logoUrl ? ui('Uploaded', 'Yüklendi') : ui('Not uploaded', 'Yüklenmedi')}</dd>
            </div>
          </dl>
        ) : (
          <p className="ws-app-empty">
            {ui(
              'You have not submitted a seller application for this marketplace yet.',
              'Bu pazaryeri için henüz satıcı başvurusu göndermediniz.',
            )}
          </p>
        )}

        {brand?.coverImageUrl ? (
          <div className="ws-app-banner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brand.coverImageUrl} alt="" />
          </div>
        ) : null}

        {status === 'pending' ? (
          <p className="ws-app-note is-wait">
            {ui(
              'Under review — please wait for a decision before applying again.',
              'İncelemede — tekrar başvurmadan önce karar bekleyin.',
            )}
          </p>
        ) : null}

        {status === 'approved' ? (
          <p className="ws-app-note is-ok">
            {ui('Approved — your store can sell on Gedikpaşa.', 'Onaylandı — mağazanız Gedikpaşa’da satış yapabilir.')}
          </p>
        ) : null}

        {status === 'rejected' ? (
          <div className="ws-app-reject">
            <b>{ui('Rejection reason', 'Red gerekçesi')}</b>
            <p>
              {brand?.rejectionReason ||
                ui(
                  'No reason was provided. You can update your details and apply again.',
                  'Gerekçe belirtilmedi. Bilgilerinizi güncelleyip tekrar başvurabilirsiniz.',
                )}
            </p>
          </div>
        ) : null}
      </div>

      <footer className="ws-app-actions">
        {!hasApp || status === 'rejected' ? (
          <Link href={applyHref} className="ws-info-btn">
            <WsIcon name="storefront" className="h-4 w-4" />
            {status === 'rejected'
              ? ui('Apply again', 'Tekrar başvur')
              : ui('Start application', 'Başvuruya başla')}
          </Link>
        ) : null}
        {status === 'pending' ? (
          <Link href={applyHref} className="ws-app-secondary">
            {ui('View application', 'Başvuruyu gör')}
          </Link>
        ) : null}
        {status === 'approved' ? (
          <Link href={dashboardHref} className="ws-info-btn">
            <WsIcon name="storefront" className="h-4 w-4" />
            {ui('Open seller panel', 'Satıcı paneline git')}
          </Link>
        ) : null}
      </footer>
    </article>
  );
}

/**
 * `embedded`: shown inside the Manage Wholesale Panel (its own sidebar, no shop header/footer),
 * at /wholesale/dashboard/profile.
 */
export default function AccountPageClient({
  embedded = false,
  fixedTab,
}: { embedded?: boolean; fixedTab?: 'details' | 'applications' } = {}) {
  const basePath = embedded ? '/wholesale/dashboard/profile' : '/wholesale/account';
  const ui = useUi();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isLoading } = useAuth();
  const initialTab = fixedTab ?? (searchParams.get('tab') === 'applications' ? 'applications' : 'details');
  const [tab, setTab] = useState<Tab>(initialTab);
  const [form, setForm] = useState<CheckoutDetails>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState('');
  const [wholesaleBrand, setWholesaleBrand] = useState<AppBrand | null>(null);
  const [retailBrand, setRetailBrand] = useState<AppBrand | null>(null);
  const [appsLoaded, setAppsLoaded] = useState(false);

  useEffect(() => {
    setTab(fixedTab ?? (searchParams.get('tab') === 'applications' ? 'applications' : 'details'));
  }, [searchParams, fixedTab]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace(`/auth/login?redirect=${encodeURIComponent(basePath)}`);
  }, [isLoading, isAuthenticated, router, basePath]);

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!isAuthenticated || !token) return;
    accountApi
      .getCheckoutDetails(token)
      .then(({ details }) => {
        if (details) {
          setForm({ ...EMPTY, ...details, country: details.country || 'Turkey' });
          setHasSaved(true);
        } else {
          setForm((prev) => ({ ...prev, fullName: user?.name || '', email: user?.email || '' }));
        }
      })
      .catch(() => setForm((prev) => ({ ...prev, fullName: user?.name || '', email: user?.email || '' })))
      .finally(() => setLoaded(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!isAuthenticated || !token) return;
    let cancelled = false;
    Promise.all([
      brandApi.getMyBrand(token).catch(() => null),
      retailBrandApi.getMyBrand(token).catch(() => null),
    ]).then(([ws, rt]) => {
      if (cancelled) return;
      const asBrand = (raw: unknown): AppBrand | null => {
        if (!raw || typeof raw !== 'object') return null;
        const b = raw as AppBrand;
        if (b.message && !b.status) return null;
        return b.status ? b : null;
      };
      setWholesaleBrand(asBrand(ws));
      setRetailBrand(asBrand(rt));
      setAppsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const set = (key: Field, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (status !== 'idle') setStatus('idle');
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError(ui('Enter a valid email address.', 'Geçerli bir e-posta girin.'));
      setStatus('error');
      return;
    }
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    setStatus('saving');
    try {
      const { details } = await accountApi.saveCheckoutDetails(form, token);
      setForm({ ...EMPTY, ...details });
      setHasSaved(true);
      setStatus('saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : ui('Could not save your details.', 'Bilgileriniz kaydedilemedi.'));
      setStatus('error');
    }
  };

  const selectTab = (next: Tab) => {
    setTab(next);
    const href = next === 'applications' ? `${basePath}?tab=applications` : basePath;
    router.replace(href, { scroll: false });
  };

  const input = (key: Field, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, wide = false) => (
    <label className={`ws-acc-field${wide ? ' is-wide' : ''}`}>
      <span>{label}</span>
      <input value={form[key] || ''} onChange={(e) => set(key, e.target.value)} {...props} />
    </label>
  );

  const displayName = user?.name?.trim() || '';
  const displayEmail = user?.email?.trim() || '';
  const initial = (displayName || displayEmail || 'U').charAt(0).toUpperCase();

  if (isLoading || !isAuthenticated) {
    return (
      <>
        {embedded ? null : <Navbar />}
        <main className={embedded ? 'ws-acc ws-acc--embedded' : 'wholesale-shell ws-acc'}>
          <div className="ws-acc-skel" style={{ marginTop: 24 }}>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="ws-shimmer" />
            ))}
          </div>
        </main>
        {embedded ? null : <Footer />}
      </>
    );
  }

  return (
    <>
      {embedded ? null : <Navbar />}
      <main className={embedded ? 'ws-acc ws-acc--embedded' : 'wholesale-shell ws-acc'}>
        {embedded ? null : (
        <header className="ws-acc-head">
          <span className="gp-acct-avatar gp-acct-avatar--xl" aria-hidden="true" suppressHydrationWarning>
            {initial}
          </span>
          <div>
            <h1 suppressHydrationWarning>{displayName || ui('My account', 'Hesabım')}</h1>
            <p suppressHydrationWarning>{displayEmail}</p>
          </div>
        </header>
        )}

        <div className={embedded ? 'ws-acc-layout ws-acc-layout--embedded' : 'ws-acc-layout'}>
          {/* In the seller panel these links live in the panel sidebar instead. */}
          {embedded ? null : (
          <nav className="ws-acc-nav" aria-label={ui('Account', 'Hesap')}>
            <button type="button" className={tab === 'details' ? 'on' : ''} onClick={() => selectTab('details')}>
              <WsIcon name="verified_user" className="h-[18px] w-[18px] shrink-0" />
              {ui('Saved details', 'Kayıtlı bilgiler')}
            </button>
            <button type="button" className={tab === 'applications' ? 'on' : ''} onClick={() => selectTab('applications')}>
              <WsIcon name="storefront" className="h-[18px] w-[18px] shrink-0" />
              {ui('Applications', 'Başvurular')}
            </button>
            <Link href="/wholesale/orders">
              <WsIcon name="description" className="h-[18px] w-[18px] shrink-0" />
              {ui('My orders', 'Siparişlerim')}
            </Link>
            <Link href="/wholesale/track-order">
              <WsIcon name="local_shipping" className="h-[18px] w-[18px] shrink-0" />
              {ui('Track an order', 'Sipariş takibi')}
            </Link>
            <Link href="/wholesale/favorites">
              <WsIcon name="favorite" className="h-[18px] w-[18px] shrink-0" />
              {ui('Favorites', 'Favoriler')}
            </Link>
            <Link href="/wholesale/help">
              <WsIcon name="headset_mic" className="h-[18px] w-[18px] shrink-0" />
              {ui('Help & Support', 'Yardım ve destek')}
            </Link>
          </nav>
          )}

          {tab === 'details' ? (
            <section className="ws-acc-card" id="checkout-details">
              <div className="ws-acc-card-head">
                <div>
                  <h2>{ui('Saved checkout details', 'Kayıtlı ödeme bilgileri')}</h2>
                  <p>
                    {ui(
                      'Used to fill in checkout automatically, so you don’t type them every time.',
                      'Ödeme sayfasını otomatik doldurmak için kullanılır; her seferinde yazmanız gerekmez.',
                    )}
                  </p>
                </div>
                {hasSaved ? <span className="ws-acc-badge">{ui('Saved', 'Kayıtlı')}</span> : null}
              </div>

              {!loaded ? (
                <div className="ws-acc-skel">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <span key={i} className="ws-shimmer" />
                  ))}
                </div>
              ) : (
                <form className="ws-acc-form" onSubmit={save} noValidate>
                  <h3>{ui('Contact', 'İletişim')}</h3>
                  <div className="ws-acc-grid">
                    {input('fullName', ui('Full name', 'Ad soyad'), { autoComplete: 'name' })}
                    {input('email', ui('Email', 'E-posta'), { type: 'email', autoComplete: 'email' })}
                    {input('phone', ui('Phone', 'Telefon'), { type: 'tel', autoComplete: 'tel', placeholder: '05XX XXX XX XX' })}
                    {input('companyName', ui('Company (optional)', 'Firma (isteğe bağlı)'), { autoComplete: 'organization' })}
                    {input('taxNumber', ui('Tax number (optional)', 'Vergi no (isteğe bağlı)'), { inputMode: 'numeric' })}
                  </div>

                  <h3>{ui('Delivery address', 'Teslimat adresi')}</h3>
                  <div className="ws-acc-grid">
                    {input('addressLine1', ui('Address', 'Adres'), { autoComplete: 'address-line1' }, true)}
                    {input('addressLine2', ui('Apartment, floor (optional)', 'Daire, kat (isteğe bağlı)'), { autoComplete: 'address-line2' }, true)}
                    {input('city', ui('City', 'Şehir'), { autoComplete: 'address-level2' })}
                    {input('state', ui('District', 'İlçe'), { autoComplete: 'address-level1' })}
                    {input('postalCode', ui('Postal code', 'Posta kodu'), { autoComplete: 'postal-code' })}
                    {input('country', ui('Country', 'Ülke'), { autoComplete: 'country-name' })}
                  </div>

                  {status === 'error' && error ? <p className="ws-help-error">{error}</p> : null}
                  {status === 'saved' ? (
                    <p className="ws-acc-ok" role="status">
                      <WsIcon name="verified" />
                      {ui('Saved. Your next checkout will be filled in with these details.', 'Kaydedildi. Bir sonraki ödemeniz bu bilgilerle doldurulacak.')}
                    </p>
                  ) : null}

                  <div className="ws-acc-actions">
                    <button type="submit" className="ws-info-btn" disabled={status === 'saving'}>
                      {status === 'saving' ? <span className="ws-rfq-spinner" aria-hidden="true" /> : <WsIcon name="verified" />}
                      {status === 'saving' ? ui('Saving...', 'Kaydediliyor...') : ui('Save details', 'Bilgileri kaydet')}
                    </button>
                    <Link href="/wholesale/products" className="ws-acc-link">
                      {ui('Continue shopping', 'Alışverişe devam et')}
                    </Link>
                  </div>
                </form>
              )}
            </section>
          ) : (
            <section className="ws-acc-card" id="applications">
              <div className="ws-acc-card-head">
                <div>
                  <h2>{ui('Seller applications', 'Satıcı başvuruları')}</h2>
                  <p>
                    {ui(
                      'Track wholesale and retail applications: pending, approved, or rejected. Rejected applications show the reason and can be submitted again.',
                      'Toptan ve perakende başvurularınızı takip edin: beklemede, onaylandı veya reddedildi. Reddedilenlerde gerekçe görünür ve tekrar başvurulabilir.',
                    )}
                  </p>
                </div>
              </div>

              {!appsLoaded ? (
                <div className="ws-acc-skel">
                  {[0, 1].map((i) => (
                    <span key={i} className="ws-shimmer" />
                  ))}
                </div>
              ) : (
                <div className="ws-app-list">
                  <ApplicationCard
                    title={ui('Wholesale seller', 'Toptan satıcı')}
                    brand={wholesaleBrand}
                    applyHref="/wholesale/brands/register"
                    dashboardHref="/wholesale/dashboard"
                    ui={ui}
                  />
                  <ApplicationCard
                    title={ui('Retail seller', 'Perakende satıcı')}
                    brand={retailBrand}
                    applyHref="/retail/brands/register"
                    dashboardHref="/retail/dashboard"
                    ui={ui}
                  />
                </div>
              )}
            </section>
          )}
        </div>
      </main>
      {embedded ? null : <Footer />}
    </>
  );
}
