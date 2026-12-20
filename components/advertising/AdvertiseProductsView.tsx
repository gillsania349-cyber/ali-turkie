'use client';

import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import { useLocale } from '@/contexts/LocaleContext';
import { useUi } from '@/components/i18n/UiText';
import { AD_PACKAGES, moneyTry, type AdMethod, type AdPackage, type AdScope } from '@/lib/advertising/packages';
import { useAuth } from '@/contexts/AuthContext';

function channelLabel(ch: string) {
  const map: Record<string, string> = {
    google: 'Google',
    youtube: 'YouTube',
    instagram: 'Instagram',
    facebook: 'Facebook',
  };
  return map[ch] || ch;
}

function packageFeatures(pkg: AdPackage, locale: 'en' | 'tr'): string[] {
  const days =
    locale === 'tr' ? `${pkg.durationDays} gün yayında` : `${pkg.durationDays}-day run`;
  const channelBits = (pkg.channels || []).map(channelLabel);
  const placeBits = pkg.placements.map((p) => p.replace(/_/g, ' '));

  if (pkg.method === 'external') {
    return [
      days,
      locale === 'tr'
        ? `Kanallar: ${channelBits.join(', ') || 'Sosyal / arama'}`
        : `Channels: ${channelBits.join(', ') || 'Social / search'}`,
      locale === 'tr' ? 'Yönetimli kampanya kurulumu' : 'Managed campaign setup',
      locale === 'tr' ? 'Panelde tıklama & müşteri takibi' : 'Clicks & customers in your dashboard',
      locale === 'tr' ? 'Marka veya ürün sayfasına yönlendirme' : 'Traffic to brand or product page',
    ];
  }

  return [
    days,
    locale === 'tr'
      ? `Yerleşim: ${placeBits.slice(0, 3).join(', ')}`
      : `Placements: ${placeBits.slice(0, 3).join(', ')}`,
    locale === 'tr' ? 'Ana sayfa / kategori görünürlüğü' : 'Homepage / category visibility',
    locale === 'tr' ? 'Ödeme sonrası ekip yerleştirir' : 'Team places your ad after payment',
    locale === 'tr' ? 'Kampanya istatistikleri panelde' : 'Campaign stats in your dashboard',
  ];
}

function PackageCards({
  method,
  locale,
  section,
  popularId,
}: {
  method: AdMethod;
  locale: 'en' | 'tr';
  section: AdScope;
  popularId?: string;
}) {
  const ui = useUi();
  const packages = AD_PACKAGES.filter((p) => p.method === method);
  const base = `/${section}/advertise`;

  return (
    <div className="grid gap-5 md:grid-cols-3">
      {packages.map((pkg) => {
        const featured = popularId ? pkg.id === popularId : false;
        const title = locale === 'tr' ? pkg.nameTr : pkg.name;
        const blurb = locale === 'tr' ? pkg.descriptionTr : pkg.description;
        const features = packageFeatures(pkg, locale);
        const label =
          pkg.method === 'external'
            ? channelLabel(pkg.channels?.[0] || 'ads')
            : locale === 'tr'
              ? 'Öne çıkan'
              : 'Featured';

        return (
          <article
            key={pkg.id}
            className={`relative flex flex-col rounded-2xl p-6 ${
              featured
                ? 'bg-[var(--ws-navy,#1a1a1f)] text-white shadow-lg shadow-[var(--gp-acc,#7A2E4A)]/15'
                : 'border border-[var(--ws-bdr,#E8E8E8)] bg-white text-[var(--ws-ink,#211622)] shadow-sm'
            }`}
          >
            {featured ? (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--ws-acc,#7A2E4A)] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                + {ui('Most popular', 'En popüler')}
              </span>
            ) : null}

            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                featured
                  ? 'border-[var(--ws-acc-lite,#d48aa6)]/40 text-[var(--ws-acc-lite,#d48aa6)]'
                  : 'border-[var(--ws-acc,#7A2E4A)]/25 bg-[var(--ws-acc-soft,#f3e4ea)] text-[var(--ws-acc,#7A2E4A)]'
              }`}
            >
              {pkg.method === 'external' ? (
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.55-2.27A1 1 0 0121 8.62v6.76a1 1 0 01-1.45.89L15 14M4 6h8a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2z" />
                </svg>
              ) : (
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.05 2.93l.9 1.82a1 1 0 00.84.55l2 .29a1 1 0 01.56 1.7l-1.45 1.41a1 1 0 00-.29.89l.34 2a1 1 0 01-1.45 1.05L11 11.9a1 1 0 00-.93 0l-1.8.95a1 1 0 01-1.45-1.05l.34-2a1 1 0 00-.29-.89L5.42 7.29a1 1 0 01.56-1.7l2-.29a1 1 0 00.84-.55l.9-1.82a1 1 0 011.33-.45z" />
                </svg>
              )}
            </div>

            <p
              className={`mt-4 text-[11px] font-bold uppercase tracking-[0.14em] ${
                featured ? 'text-[var(--ws-acc-lite,#d48aa6)]' : 'text-[var(--ws-acc,#7A2E4A)]'
              }`}
            >
              {label}
            </p>
            <h3
              className={`mt-2 text-xl font-semibold leading-snug tracking-tight ${
                featured ? 'text-white' : 'text-[var(--ws-ink,#211622)]'
              }`}
            >
              {title}
            </h3>
            <p className={`mt-2 text-sm leading-relaxed ${featured ? 'text-white/65' : 'text-[var(--ws-muted,#6f626d)]'}`}>
              {blurb}
            </p>

            <div className="mt-5">
              <p className={`text-3xl font-bold tracking-tight ${featured ? 'text-white' : 'text-[var(--ws-ink,#211622)]'}`}>
                {moneyTry(pkg.priceTry, locale)}
                <span className={`ml-1 text-sm font-medium ${featured ? 'text-white/50' : 'text-[var(--ws-pale,#8a8088)]'}`}>
                  / {pkg.durationDays} {ui('days', 'gün')}
                </span>
              </p>
              <span
                className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  featured
                    ? 'bg-[var(--ws-grn,#2f6b3a)]/35 text-emerald-100'
                    : 'bg-[var(--ws-acc-soft,#f3e4ea)] text-[var(--ws-acc-dk,#5a1f37)]'
                }`}
              >
                {ui('Pay once · track in dashboard', 'Bir kez öde · panelde izle')}
              </span>
            </div>

            <div className={`my-5 h-px ${featured ? 'bg-white/10' : 'bg-[var(--ws-bdr,#E8E8E8)]'}`} />

            <p
              className={`text-[10px] font-bold uppercase tracking-[0.14em] ${
                featured ? 'text-[var(--ws-acc-lite,#d48aa6)]' : 'text-[var(--ws-pale,#8a8088)]'
              }`}
            >
              {ui("What's included", 'Neler dahil')}
            </p>
            <ul className="mt-3 flex-1 space-y-2.5">
              {features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      featured
                        ? 'bg-[var(--ws-acc,#7A2E4A)] text-white'
                        : 'bg-[var(--ws-acc-soft,#f3e4ea)] text-[var(--ws-acc,#7A2E4A)]'
                    }`}
                  >
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                  <span className={featured ? 'text-white/85' : 'text-[var(--ws-ink2,#4b3c49)]'}>{f}</span>
                </li>
              ))}
            </ul>

            <Link
              href={`${base}/checkout?package=${pkg.id}`}
              className={`mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-bold uppercase tracking-wide transition ${
                featured
                  ? 'bg-[var(--ws-acc,#7A2E4A)] text-white hover:bg-[var(--ws-acc-dk,#5a1f37)]'
                  : 'border border-[var(--ws-ink,#211622)] text-[var(--ws-ink,#211622)] hover:bg-[var(--ws-acc,#7A2E4A)] hover:border-[var(--ws-acc,#7A2E4A)] hover:text-white'
              }`}
            >
              {ui('Choose package', 'Paketi seç')}
              <span aria-hidden>→</span>
            </Link>
          </article>
        );
      })}
    </div>
  );
}

export default function AdvertiseProductsView({ section = 'wholesale' }: { section?: AdScope }) {
  const ui = useUi();
  const { locale } = useLocale();
  const { isAuthenticated } = useAuth();
  const loc = locale === 'tr' ? 'tr' : 'en';
  const isRetail = section === 'retail';
  const campaignsPath = `/${section}/dashboard/campaigns`;
  const ShellNav = isRetail ? RetailNavbar : Navbar;
  const ShellFoot = isRetail ? RetailFooter : Footer;

  return (
    <div className={`min-h-screen bg-[var(--ws-bg2,#f5f5f5)] ${isRetail ? '' : 'wholesale-theme'}`}>
      <ShellNav />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--ws-muted,#6f626d)]">
            {ui('Pick a package to promote your brand or products.', 'Marka veya ürünlerinizi tanıtmak için paket seçin.')}
          </p>
          <Link
            href={isAuthenticated ? campaignsPath : `/auth/login?redirect=${campaignsPath}`}
            className="inline-flex h-10 items-center rounded-xl border border-[var(--ws-bdr,#E8E8E8)] bg-white px-4 text-sm font-semibold text-[var(--ws-ink,#211622)] hover:border-[var(--ws-acc,#7A2E4A)] hover:text-[var(--ws-acc,#7A2E4A)]"
          >
            {ui('My campaign stats', 'Kampanya istatistiklerim')}
          </Link>
        </div>

        <section className="mb-14">
          <div className="mb-6 max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ws-acc,#7A2E4A)]">
              {ui('External channels', 'Dış kanallar')}
            </p>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--ws-ink,#211622)]">
              Google · YouTube · Instagram · Facebook
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ws-muted,#6f626d)]">
              {ui(
                'Managed ads that send shoppers to your brand or product pages.',
                'Marka veya ürün sayfalarınıza alışverişçi getiren yönetimli reklamlar.',
              )}
            </p>
          </div>
          <PackageCards method="external" locale={loc} section={section} popularId="ext-google-yt-14" />
        </section>

        <section className="mb-14">
          <div className="mb-6 max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ws-acc,#7A2E4A)]">
              {ui('On our website', 'Web sitemizde')}
            </p>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--ws-ink,#211622)]">
              {ui('Within website · Featured', 'Site içi · Öne çıkan')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ws-muted,#6f626d)]">
              {isRetail
                ? ui(
                    'Highlight a product or your brand on the retail storefront Featured placements.',
                    'Ürününüzü veya markanızı perakende vitrinde Öne çıkan yerleşimlerde vurgulayın.',
                  )
                : ui(
                    'Highlight a product or your brand on homepage Featured and category placements.',
                    'Ürününüzü veya markanızı ana sayfa Öne çıkan ve kategori yerleşimlerinde vurgulayın.',
                  )}
            </p>
          </div>
          <PackageCards method="featured" locale={loc} section={section} popularId="feat-category-7" />
        </section>
      </main>
      <ShellFoot />
    </div>
  );
}
