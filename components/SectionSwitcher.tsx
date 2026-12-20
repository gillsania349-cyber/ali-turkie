'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import { Inter } from 'next/font/google';
import { usePathname } from 'next/navigation';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLocale } from '@/contexts/LocaleContext';
import { isPanelPath, useSiteChrome, worldFromPath } from '@/components/site/site-chrome';
import type { MessageKey } from '@/lib/i18n/messages';

/**
 * Moves between the marketplaces without going back to the landing page.
 *
 * Each section owns its own header and none of them linked to the others, so
 * reaching Retail from Wholesale meant navigating back out to `/`. This strip
 * is rendered at the top of all three, and takes the colour of the section
 * the visitor is in.
 */
const SECTIONS = [
  {
    href: '/wholesale',
    labelKey: 'section.wholesale',
    theme: 'wholesale',
    tagline: { en: 'Bulk buying for businesses', tr: 'İşletmeler için toptan alım' },
  },
  {
    href: '/retail',
    labelKey: 'section.retail',
    theme: 'retail',
    tagline: { en: 'Brand stores, single pieces', tr: 'Marka mağazaları, tek ürün' },
  },
  {
    href: '/social',
    labelKey: 'section.social',
    theme: 'social',
    tagline: { en: 'Reels, live shopping & exchange', tr: 'Reels, canlı alışveriş ve takas' },
  },
] as const satisfies ReadonlyArray<{
  href: string;
  labelKey: MessageKey;
  theme: string;
  tagline: { en: string; tr: string };
}>;

type Section = (typeof SECTIONS)[number];

/** One font for the bar on every section, so the pills keep the same size and place. */
const barFont = Inter({ subsets: ['latin', 'latin-ext'], weight: ['500', '600', '700'], display: 'swap' });

function activeSection(pathname: string): Section | null {
  return SECTIONS.find((s) => pathname === s.href || pathname.startsWith(`${s.href}/`)) ?? null;
}

function SectionIcon({ theme }: { theme: Section['theme'] }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'gp-sections-ico',
  };
  if (theme === 'wholesale') {
    return (
      <svg {...common}>
        <path d="m3.5 8 8.5-4 8.5 4-8.5 4z" />
        <path d="M3.5 8v8l8.5 4 8.5-4V8M12 12v8" />
      </svg>
    );
  }
  if (theme === 'retail') {
    return (
      <svg {...common}>
        <path d="M5 8h14l-1 12H6L5 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <path d="m10 9 5 3-5 3z" />
    </svg>
  );
}

interface SectionSwitcherProps {
  /**
   * Reserve the retail storefront's fixed 4rem icon rail, which otherwise
   * covers the first item on large screens.
   */
  railOffset?: boolean;
  /**
   * Render the pills only, with no bar of their own, so a section that already
   * has a utility strip can host them instead of stacking a second look-alike
   * bar on top of it.
   */
  inline?: boolean;
  /** Light text for a dark bar. The default pills are for a white bar. */
  tone?: 'light' | 'dark' | 'purple';
  /** Hide the language toggle when the section header already has one. */
  showLanguage?: boolean;
}

function SectionSwitcherLegacy({
  railOffset = false,
  inline = false,
  tone = 'light',
  showLanguage = true,
}: SectionSwitcherProps) {
  const pathname = usePathname() || '';
  const current = activeSection(pathname);
  const { t, locale } = useLocale();

  // Seller dashboards have their own sidebar; the marketplace bar would cover it.
  if (!inline && /^\/(retail|wholesale)\/dashboard(\/|$)/.test(pathname)) return null;

  if (inline && tone === 'purple') {
    // Same pills (size and spacing) as the full bar, so they don't shift between sections.
    return (
      <nav
        aria-label="Marketplace sections"
        className={`gp-sections-pills ${barFont.className}`}
        style={{ '--gs-active': '#7A2E4A' } as CSSProperties}
      >
        {SECTIONS.map((section) => {
          const isActive = current?.href === section.href;
          return (
            <Link
              key={section.href}
              href={section.href}
              aria-current={isActive ? 'page' : undefined}
              className={`gp-sections-pill gp-sections-pill--${section.theme}${isActive ? ' is-active' : ''}`}
            >
              <SectionIcon theme={section.theme} />
              {t(section.labelKey)}
            </Link>
          );
        })}
      </nav>
    );
  }

  if (inline) {
    return (
      <nav aria-label="Marketplace sections" className="flex items-center gap-1">
        {SECTIONS.map((section) => {
          const isActive = current?.href === section.href;
          return (
            <Link
              key={section.href}
              href={section.href}
              aria-current={isActive ? 'page' : undefined}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm font-semibold transition-colors ${
                tone === 'purple'
                  ? isActive
                    ? 'bg-white text-[var(--gp-acc,#7A2E4A)] shadow-sm'
                    : 'text-white/90 hover:bg-white/10 hover:text-white'
                  : tone === 'dark'
                    ? isActive
                      ? 'bg-white/10 text-white'
                      : 'text-white/60 hover:bg-white/10 hover:text-white'
                    : isActive
                      ? 'bg-[#0F172A] text-white'
                      : 'text-[#475569] hover:bg-gray-100 hover:text-[#0F172A]'
              }`}
            >
              <SectionIcon theme={section.theme} />
              {t(section.labelKey)}
            </Link>
          );
        })}
      </nav>
    );
  }

  const theme = current?.theme ?? 'neutral';
  const tr = (en: string, trText: string) => (locale === 'tr' ? trText : en);
  const links: Array<{ href: string; label: string; icon: UtilityIconName }> =
    theme === 'retail'
      ? [
          { href: '/retail/swap', label: tr('Swap', 'Takas'), icon: 'swap' },
          { href: '/retail/orders', label: tr('My orders', 'Siparişlerim'), icon: 'truck' },
          { href: '/retail/brands/register', label: t('nav.sell'), icon: 'store' },
          { href: '/legal/contact', label: t('nav.help'), icon: 'headset' },
        ]
      : theme === 'social'
        ? [
            { href: '/social/shop', label: tr('Shop', 'Mağaza'), icon: 'bag' },
            { href: '/social/exchange', label: tr('Exchange', 'Takas'), icon: 'swap' },
            { href: '/social/live', label: tr('Live', 'Canlı'), icon: 'live' },
            { href: '/legal/contact', label: t('nav.help'), icon: 'headset' },
          ]
        : [{ href: '/legal/contact', label: t('nav.help'), icon: 'headset' }];

  return (
    <div className={`gp-sections gp-sections--${theme}${railOffset ? ' gp-sections--rail' : ''} ${barFont.className}`}>
      <nav aria-label="Marketplace sections" className="gp-sections-inner">
        <div className="gp-sections-pills">
          {SECTIONS.map((section) => {
            const isActive = current?.href === section.href;
            return (
              <Link
                key={section.href}
                href={section.href}
                aria-current={isActive ? 'page' : undefined}
                className={`gp-sections-pill gp-sections-pill--${section.theme}${isActive ? ' is-active' : ''}`}
              >
                <SectionIcon theme={section.theme} />
                {t(section.labelKey)}
              </Link>
            );
          })}
        </div>
        <div className="gp-sections-links">
          {links.map((link) => (
            <Link key={link.href + link.label} href={link.href} className="gp-sections-link">
              <UtilityIcon name={link.icon} />
              {link.label}
            </Link>
          ))}
          {showLanguage ? (
            <div className="gp-sections-lang">
              <LanguageSwitcher />
            </div>
          ) : null}
        </div>
      </nav>
    </div>
  );
}

type UtilityIconName = 'swap' | 'truck' | 'store' | 'headset' | 'bag' | 'live';

function UtilityIcon({ name }: { name: UtilityIconName }) {
  const p = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'gp-sections-ico',
  };
  switch (name) {
    case 'swap':
      return <svg {...p}><path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5" /></svg>;
    case 'truck':
      return <svg {...p}><path d="M3 6.5h11v9H3zM14 10h4l3 3v2.5h-7" /><circle cx="7" cy="17.5" r="1.6" /><circle cx="17" cy="17.5" r="1.6" /></svg>;
    case 'store':
      return <svg {...p}><path d="M4 10h16v10H4z" /><path d="M3 10 5 4h14l2 6M9 20v-5h6v5" /></svg>;
    case 'bag':
      return <svg {...p}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>;
    case 'live':
      return <svg {...p}><circle cx="12" cy="12" r="2.5" /><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" /></svg>;
    default:
      return <svg {...p}><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3.5" y="13.5" width="4" height="6" rx="1.5" /><rect x="16.5" y="13.5" width="4" height="6" rx="1.5" /></svg>;
  }
}

/**
 * Hidden while the shared storefront header (SiteHeaderShell) is shown: its world
 * tabs replace this strip. Seller panels keep it.
 */
export default function SectionSwitcher(props: SectionSwitcherProps) {
  const siteChrome = useSiteChrome();
  const path = usePathname();
  if (siteChrome || (!props.inline && worldFromPath(path) && !isPanelPath(path))) return null;
  return <SectionSwitcherLegacy {...props} />;
}
