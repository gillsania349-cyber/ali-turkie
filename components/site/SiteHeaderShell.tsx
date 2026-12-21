'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useInPanel } from '@/components/dashboard/panel-embed-context';
import { LAST_WORLD_KEY, SiteChromeContext, isAuthPath, isPanelPath, type World } from './site-chrome';
import SiteHeader from './SiteHeader';
import CookieBanner from './CookieBanner';
import SiteFooter from './SiteFooter';
import WorldRail from './WorldRail';
import '@/app/gp-site.css';
import '@/app/gp-skin.css';

/**
 * The page column beside the left icon rail. The rail is fixed to the left edge of the screen and starts
 * right under the logo/search row (beside the Wholesale · Retail · Social row). This measures the header
 * and hands the CSS --gpr-top (where the rail starts), --gpr-hl / --gpr-hr (the header content's side
 * gaps, so the page lines up with the logo and the cart).
 */
function GprMain({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const inner = document.querySelector<HTMLElement>('.gps-hdr-in');
      const bar = document.querySelector<HTMLElement>('.gps-hdr');
      if (inner) {
        const h = inner.getBoundingClientRect();
        root.style.setProperty('--gpr-hl', `${Math.round(h.left)}px`);
        root.style.setProperty('--gpr-hr', `${Math.max(16, Math.round(root.clientWidth - h.right))}px`);
      }
      if (bar) root.style.setProperty('--gpr-top', `${Math.max(0, Math.round(bar.getBoundingClientRect().bottom))}px`);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(root);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update);
    };
  }, []);
  return (
    <div className="gpr-main" ref={ref}>
      {children}
    </div>
  );
}

const SITE_FONTS =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Inter+Tight:wght@600;700;800&display=swap';

/**
 * Shared storefront header for the three marketplaces: utility strip, logo,
 * search, account actions, world tabs and category bar. Only the header is
 * shared; page bodies and footers keep their own design. The old per-section
 * headers read SiteChromeContext and step aside while this one is shown.
 * Seller panels (and anything embedded in them) are passed through untouched.
 */
export default function SiteHeaderShell({
  world,
  full = false,
  children,
}: {
  world: World | null;
  /** Whole page in the storefront design: content inside .gp-site, with the shared footer (the home page). */
  full?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const inPanel = useInPanel();
  const panel = inPanel || isPanelPath(pathname);
  useEffect(() => {
    if (!world || panel) return;
    try {
      localStorage.setItem(LAST_WORLD_KEY, world);
    } catch {
      /* storage blocked */
    }
  }, [world, panel]);
  if (panel) return <>{children}</>;
  // Sign-in and sign-up pages stand alone: no header, rail or footer (the old section navbars stay
  // hidden too, because the chrome context is still on).
  if (isAuthPath(pathname)) return <SiteChromeContext.Provider value>{children}</SiteChromeContext.Provider>;
  if (full) {
    return (
      <SiteChromeContext.Provider value>
        <link rel="stylesheet" href={SITE_FONTS} />
        <div className="gp-site" data-world={world || 'home'}>
          <SiteHeader world={world} />
          <div className="gps-main">{children}</div>
          <SiteFooter />
          <CookieBanner />
        </div>
      </SiteChromeContext.Provider>
    );
  }
  return (
    <SiteChromeContext.Provider value>
      {/* display: contents, so the sticky header sticks along the whole page */}
      {/* Inter + Inter Tight from the v4.15 design (next/font trips a Turbopack bug here) */}
      <link rel="stylesheet" href={SITE_FONTS} />
      <div className="gp-site gp-site--bar" data-world={world || 'home'}>
        <SiteHeader world={world} />
        <CookieBanner />
      </div>
      {/* the landing page's colours and fonts for the section (see gp-skin.css) */}
      <div className="gp-skin" data-world={world || 'home'}>
        {world === 'p' || world === 's' ? (
          // left icon rail (retail and social only) beside the page (see WorldRail / .gpr in gp-site.css)
          <div className="gpr-wrap" data-w={world}>
            <WorldRail world={world} />
            <GprMain>{children}</GprMain>
          </div>
        ) : (
          children
        )}
      </div>
      {/* shared footer; the old per-section footers step aside (useSiteChrome) */}
      <div className="gp-site gp-site--scope" data-world={world || 'home'}>
        <SiteFooter />
      </div>
    </SiteChromeContext.Provider>
  );
}
