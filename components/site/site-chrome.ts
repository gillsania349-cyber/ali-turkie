'use client';

import { createContext, useContext } from 'react';

/** The three marketplaces ("worlds") of the storefront. */
export type World = 't' | 'p' | 's';

export const WORLD_HOME: Record<World, string> = { t: '/wholesale', p: '/retail', s: '/social' };

/** sessionStorage: the world (or 'home') a world change started from, so the next page plays the bar animation. */
export const WORLD_ANIM_KEY = 'gps-world-anim';
/** localStorage: the last world visited, for the bridge page's "continue where you left off" chip. */
export const LAST_WORLD_KEY = 'gps-last-world';

/**
 * True while a page is rendered inside the new shared storefront chrome
 * (StorefrontShell). The old per-section navbars and footers return null then,
 * so pages that still render them do not show two headers.
 */
export const SiteChromeContext = createContext(false);

export function useSiteChrome() {
  return useContext(SiteChromeContext);
}

/**
 * Seller panels, dashboards and the social seller area keep their own design and
 * chrome; the storefront shell leaves them untouched.
 */
const PANEL_PATTERNS: RegExp[] = [
  /^\/wholesale\/dashboard(\/|$)/,
  /^\/retail\/dashboard(\/|$)/,
  /^\/social\/account(\/|$)/,
  /^\/social\/products\/new(\/|$)/,
  /^\/social\/products\/import-[^/]+(\/|$)/,
  /^\/social\/products\/[^/]+\/edit(\/|$)/,
  /^\/social\/profile\/me\/payouts(\/|$)/,
  /^\/social\/profile\/payout(\/|$)/,
  /^\/social\/exchange\/manage(\/|$)/,
];

/** Sign-in and sign-up pages: shown on their own, without the storefront header, rail and footer. */
const AUTH_PATTERNS: RegExp[] = [/^\/auth(\/|$)/, /^\/(retail|wholesale|social)\/(signin|signup|login)(\/|$)/];

export function isAuthPath(pathname: string | null | undefined) {
  const p = pathname || '';
  return AUTH_PATTERNS.some((re) => re.test(p));
}

export function isPanelPath(pathname: string | null | undefined) {
  const p = pathname || '';
  return PANEL_PATTERNS.some((re) => re.test(p));
}

export function worldFromPath(pathname: string | null | undefined): World | null {
  const p = pathname || '';
  if (p.startsWith('/wholesale')) return 't';
  if (p.startsWith('/retail')) return 'p';
  if (p.startsWith('/social')) return 's';
  return null;
}
