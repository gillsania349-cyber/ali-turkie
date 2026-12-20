'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { useUi } from '@/components/i18n/UiText';

/** localStorage key holding the visitor's cookie choice. */
export const COOKIE_KEY = 'gp_cookie_choice';
/** Fired on window after the visitor picks; detail is the choice. */
export const COOKIE_EVENT = 'gp-cookie-choice';

export type CookieChoice = 'necessary' | 'all';

/**
 * The visitor's cookie choice, or null when they have not chosen yet.
 * Personalisation and campaign measurement must only run when this is 'all'.
 */
export function getCookieChoice(): CookieChoice | null {
  try {
    const v = localStorage.getItem(COOKIE_KEY);
    return v === 'necessary' || v === 'all' ? v : null;
  } catch {
    return null;
  }
}

/** Cookie notice shown at the bottom of storefront pages until the visitor chooses. */
export default function CookieBanner() {
  const ui = useUi();
  const [show, setShow] = useState(false);
  useEffect(() => {
    // Read after mount: localStorage is not available while rendering on the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(getCookieChoice() === null);
  }, []);

  const choose = (v: CookieChoice) => {
    try {
      localStorage.setItem(COOKIE_KEY, v);
    } catch {
      /* storage blocked: hide for this visit only */
    }
    window.dispatchEvent(new CustomEvent(COOKIE_EVENT, { detail: v }));
    setShow(false);
  };

  if (!show) return null;
  return (
    <div className="gps-cookie" role="dialog" aria-label={ui('Cookie notice', 'Çerez bildirimi')}>
      <span className="gps-ck">
        <Info size={20} strokeWidth={1.8} />
      </span>
      <p>
        <b>{ui('We use cookies.', 'Çerezleri kullanıyoruz.')}</b>{' '}
        {ui(
          'Besides the cookies the site needs to work, we use cookies to personalise your experience and measure campaigns. Details in the ',
          'Sitenin çalışması için gerekli çerezlerin yanında, deneyimini kişiselleştirmek ve kampanyaları ölçmek için çerezler kullanıyoruz. Ayrıntılar ',
        )}
        <Link href="/legal/privacy">{ui('Privacy policy', 'Gizlilik Politikası')}</Link>
        {ui(' and ', ' ve ')}
        <Link href="/legal/kvkk">{ui('KVKK notice', 'KVKK Aydınlatma Metni')}</Link>
        {ui('.', '’nde.')}
      </p>
      <button className="gps-btn gps-btn-line gps-btn-sm" type="button" onClick={() => choose('necessary')}>
        {ui('Necessary only', 'Yalnızca gerekli')}
      </button>
      <button className="gps-btn gps-btn-dark gps-btn-sm" type="button" onClick={() => choose('all')}>
        {ui('Accept all', 'Tümünü kabul et')}
      </button>
    </div>
  );
}
