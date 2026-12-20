'use client';
import { useSiteChrome } from '@/components/site/site-chrome';
import { useInPanel } from '@/components/dashboard/panel-embed-context';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import PaymentMethodLogos from '@/components/payments/PaymentMethodLogos';
import { LEGAL_LINKS } from '@/app/legal/_components/legal-links';
import { useLocale } from '@/contexts/LocaleContext';
import { useUi } from '@/components/i18n/UiText';

// The platform's core policy documents, surfaced in the footer so buyers,
// sellers and payment institutions can reach them from any page.
const FOOTER_LEGAL_HREFS = [
  '/legal/terms',
  '/legal/privacy',
  '/legal/distance-sales-contract',
  '/legal/delivery',
  '/legal/cancellation-and-refund',
  '/legal/kvkk',
  '/legal/contact',
];

const FOOTER_LEGAL_LINKS = FOOTER_LEGAL_HREFS.map(
  (href) => LEGAL_LINKS.find((link) => link.href === href)!,
);

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const SOCIALS = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/',
    path: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z',
  },
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/',
    path: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  },
  {
    label: 'X',
    href: 'https://x.com/',
    path: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/',
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  },
];

function SocialLinks() {
  return (
    <div className="mt-5 flex gap-2">
      {SOCIALS.map((item) => (
        <a
          key={item.label}
          href={item.href}
          target="_blank"
          rel="noreferrer"
          aria-label={item.label}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-[var(--gp-acc,#7A2E4A)]"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
            <path d={item.path} />
          </svg>
        </a>
      ))}
    </div>
  );
}

function NewsSubscribe() {
  const ui = useUi();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setStatus('sending');
    setMessage('');
    try {
      const response = await fetch(`${API_BASE_URL}/support/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof data.message === 'string' ? data.message : 'Could not subscribe');
      }
      setStatus('sent');
      setMessage(
        data.already
          ? ui('This email is already subscribed.', 'Bu e-posta zaten kayıtlı.')
          : ui('You are subscribed. Watch your inbox for news.', 'Kaydınız alındı. Haberler e-postanıza gelecek.'),
      );
      setEmail('');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : ui('Could not subscribe.', 'Kayıt olunamadı.'));
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 max-w-md">
      <p className="text-sm font-bold text-white">{ui('Subscribe for news', 'Haberler için abone olun')}</p>
      <p className="mt-1 text-xs leading-5 text-white/60">
        {ui('New arrivals, offers, and wholesale updates.', 'Yeni ürünler, fırsatlar ve toptan duyurular.')}
      </p>
      <div className="mt-3 flex gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={ui('Email address', 'E-posta adresi')}
          className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-white outline-none placeholder:text-white/40"
        />
        <button
          type="submit"
          disabled={status === 'sending'}
          className="rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#111114] disabled:opacity-70"
        >
          {status === 'sending' ? ui('Sending…', 'Gönderiliyor…') : ui('Subscribe', 'Abone ol')}
        </button>
      </div>
      {message ? (
        <p className={`mt-2 text-xs ${status === 'error' ? 'text-red-300' : 'text-[var(--gp-acc-lite,#E7B6C8)]'}`}>{message}</p>
      ) : null}
    </form>
  );
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={`${title}-${link.href}-${link.label}`}>
            <Link href={link.href} className="text-sm text-white/70 transition-colors hover:text-white">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Hidden when the page is shown inside the seller panel (it has its own sidebar). */
function FooterLegacy() {
  const inPanel = useInPanel();
  return inPanel ? null : <FooterContent />;
}

function FooterContent() {
  const pathname = usePathname();
  const isWholesale = pathname?.startsWith('/wholesale') ?? false;
  const { t, locale } = useLocale();
  const ui = useUi();

  if (isWholesale) {
    const shopLinks = [
      { href: '/wholesale/products', label: t('nav.allProducts') },
      { href: '/wholesale/brands', label: t('nav.brands') },
      { href: '/wholesale/popular', label: t('nav.popular') },
      { href: '/wholesale/new-arrivals', label: t('nav.new') },
      { href: '/wholesale/sale', label: t('nav.sale') },
      { href: '/wholesale/coupons', label: t('nav.coupons') },
      { href: '/wholesale/rfq', label: t('nav.rfq') },
    ];
    const companyLinks = [
      { href: '/wholesale/advertise', label: t('nav.advertise') },
      { href: '/wholesale/about', label: t('nav.about') },
      { href: '/wholesale/brands/register', label: t('nav.sell') },
      { href: '/wholesale/help', label: t('nav.help') },
      { href: '/wholesale/cart', label: t('nav.cart') },
      { href: '/wholesale/favorites', label: t('nav.favorites') },
      { href: '/wholesale/orders', label: t('nav.orders') },
      { href: '/wholesale/track-order', label: locale === 'tr' ? 'Sipariş takibi' : 'Track order' },
    ];
    const legalLinks = [
      { href: '/legal/privacy', label: ui('Privacy Policy', 'Gizlilik Politikası') },
      { href: '/legal/terms', label: ui('Terms of Use', 'Kullanım Koşulları') },
      { href: '/legal/kvkk', label: ui('KVKK Notice', 'KVKK Aydınlatma Metni') },
      { href: '/legal/delivery', label: ui('Delivery', 'Teslimat ve Kargo') },
      { href: '/legal/cancellation-and-refund', label: ui('Cancellation & Refund', 'İptal ve İade') },
      { href: '/legal/distance-sales-contract', label: ui('Distance Sales', 'Mesafeli Satış') },
      { href: '/legal/contact', label: ui('Contact', 'İletişim') },
      { href: '/legal', label: ui('All legal documents', 'Tüm yasal belgeler') },
    ];

    return (
      <footer className="ws-site-footer">
        <div className="wholesale-shell py-12">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <p className="text-lg font-extrabold text-white">
                Gedik<span className="text-[var(--gp-acc-lite,#E7B6C8)]">paşa</span>
              </p>
              <p className="mt-3 max-w-xs text-sm leading-6 text-white/70">
                {t('footer.tagline')}
              </p>
              <p className="mt-4 text-sm leading-6 text-white/70">
                Emin Sinan Mah. Emin Sinan Hamamı Sk. No:15C, Fatih / İstanbul
              </p>
              <p className="mt-2 text-xs text-white/55">MERSİS No: 0128-0430-2540-0010</p>
              <SocialLinks />
              <NewsSubscribe />
            </div>
            <FooterColumn title={ui('Marketplace', 'Pazar')} links={shopLinks} />
            <FooterColumn title={ui('Company', 'Şirket')} links={companyLinks} />
            <FooterColumn title={ui('Legal', 'Yasal')} links={legalLinks} />
          </div>
        </div>
        <div className="border-t border-white/10 bg-[#0a0a0c]">
          <div className="wholesale-shell flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-white/60">{t('footer.copyright')}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
              <Link href="/legal/privacy" className="text-white/70 hover:text-white">
                {ui('Privacy Policy', 'Gizlilik Politikası')}
              </Link>
              <Link href="/legal/terms" className="text-white/70 hover:text-white">
                {ui('Terms of Use', 'Kullanım Koşulları')}
              </Link>
              <Link href="/legal/contact" className="text-white/70 hover:text-white">
                {ui('Contact', 'İletişim')}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      className={
        isWholesale
          ? 'bg-[var(--ws-surf)] border-t border-[var(--ws-bdr)] mt-auto'
          : 'bg-white border-t border-gray-100'
      }
    >
      <div className={isWholesale ? 'wholesale-shell py-12 md:py-16' : 'max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16'}>
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr] gap-8 md:gap-12 mb-12">
          {/* Left Side - CTA Section */}
          <div className="lg:pl-4">
            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-[#0F172A] mb-6 md:mb-8 leading-tight">
              {t('footer.headline')}
            </h2>
            <div className="flex flex-row gap-4 flex-wrap">
              <Link href="/auth/signup" className="px-4 py-2 sm:px-6 sm:py-3 border-2 border-[#0F172A] bg-white text-[#0F172A] font-semibold rounded-lg hover:bg-[#FAFAFA] transition-colors whitespace-nowrap text-sm sm:text-base">
                {t('footer.buy')}
              </Link>
              <Link href="/auth/signup" className="px-4 py-2 sm:px-6 sm:py-3 border-2 border-[#0F172A] bg-white text-[#0F172A] font-semibold rounded-lg hover:bg-[#FAFAFA] transition-colors whitespace-nowrap text-sm sm:text-base">
                {t('footer.sell')}
              </Link>
            </div>
          </div>

          {/* Right Side - Links Section */}
          <div className="flex flex-col gap-6">
            {/* Social Media Icons - Top Right */}
            <div className="flex justify-start lg:justify-end">
              <div className="flex gap-4">
                <Link 
                  href="#" 
                  className="w-6 h-6 text-[#0F172A] hover:text-[#18181B] transition-colors"
                  aria-label="Instagram"
                >
                  <svg fill="currentColor" viewBox="0 0 24 24" className="w-full h-full">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </Link>
                <Link 
                  href="#" 
                  className="w-6 h-6 text-[#0F172A] hover:text-[#18181B] transition-colors"
                  aria-label="Facebook"
                >
                  <svg fill="currentColor" viewBox="0 0 24 24" className="w-full h-full">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </Link>
                <Link 
                  href="#" 
                  className="w-6 h-6 text-[#0F172A] hover:text-[#18181B] transition-colors"
                  aria-label="Twitter"
                >
                  <svg fill="currentColor" viewBox="0 0 24 24" className="w-full h-full">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </Link>
              </div>
            </div>

            {/* Links Columns */}
            <div className="flex flex-row flex-wrap justify-between md:justify-start gap-8 md:gap-12">
              {/* Company Column */}
              <div>
                <h3 className="font-semibold text-[#0F172A] mb-4">Company</h3>
                <ul className="space-y-3">
                  <li>
                    <Link href="#" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      About us
                    </Link>
                  </li>
                  <li>
                    <Link href="#" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      Newsroom
                    </Link>
                  </li>
                  <li>
                    <Link href="#" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      Careers
                    </Link>
                  </li>
                  <li>
                    <Link href="#" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      Affiliates
                    </Link>
                  </li>
                  <li>
                    <Link href="#" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      Blog
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Explore Column */}
              <div>
                <h3 className="font-semibold text-[#0F172A] mb-4">Explore</h3>
                <ul className="space-y-3">
                  <li>
                    <Link href="#" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      Help center
                    </Link>
                  </li>
                  <li>
                    <Link href="#" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      Marketplace
                    </Link>
                  </li>
                  <li>
                    <Link href="#" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      Sell on Marketplace
                    </Link>
                  </li>
                  <li>
                    <Link href="#" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      POS integration
                    </Link>
                  </li>
                  <li>
                    <Link href="#" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      How it works
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Legal Column */}
              <div>
                <h3 className="font-semibold text-[#0F172A] mb-4">Yasal Belgeler</h3>
                <ul className="space-y-3">
                  {FOOTER_LEGAL_LINKS.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link href="/legal" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                      Tüm yasal belgeler
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Section */}
        <div className="pt-8 border-t border-gray-100">
          <div className="flex justify-center mb-6">
            <PaymentMethodLogos variant="colored" />
          </div>
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <Link href="/legal/terms" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                Kullanım Koşulları
              </Link>
              <span className="text-[#CBD5E1]">•</span>
              <Link href="/legal/privacy" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                Gizlilik Politikası
              </Link>
              <span className="text-[#CBD5E1]">•</span>
              <Link href="/legal/kvkk" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                KVKK Aydınlatma Metni
              </Link>
              <span className="text-[#CBD5E1]">•</span>
              <Link href="/legal/cancellation-and-refund" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                İptal ve İade
              </Link>
              <span className="text-[#CBD5E1]">•</span>
              <Link href="/legal/contact" className="text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                İletişim
              </Link>
            </div>
            <p className="text-sm text-[#64748B]">
              © 2026 Gedikpascha – BABİL DERİ SAN. VE DIŞ TİC. LTD. ŞTİ. tarafından işletilmektedir.
            </p>
            <p className="text-xs text-[#94A3B8]">
              MERSİS No: 0128-0430-2540-0010 · Emin Sinan Mah. Emin Sinan Hamamı Sk. No:15C, Fatih / İstanbul
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** Hidden while the shared storefront footer (SiteHeaderShell) is shown. */
export default function Footer() {
  const siteChrome = useSiteChrome();
  if (siteChrome) return null;
  return <FooterLegacy />;
}
