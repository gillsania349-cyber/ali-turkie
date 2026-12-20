'use client';

import { useSiteChrome } from '@/components/site/site-chrome';
import Link from 'next/link';
import { FormEvent, useState } from 'react';

function RetailFooterLegacy() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const onSubscribe = (e: FormEvent) => {
    e.preventDefault();
    const v = email.trim();
    if (!v || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      setMsg({ type: 'err', text: 'Enter a valid email address.' });
      return;
    }
    setMsg({ type: 'ok', text: 'Thanks — you are on the list.' });
    setEmail('');
  };

  return (
    <footer className="gp-site-footer">
      <div className="gp-foot-top">
        <div className="gp-foot-brand">
          <Link href="/retail" className="gp-logo">
            Gedikpascha <span>RETAIL</span>
          </Link>
          <p>
            Shoes from Gedikpaşa&apos;s makers and brands, plus beauty and clothing — original products from verified
            stores.
          </p>
          <ul className="gp-foot-trust">
            <li>Secure payment</li>
            <li>Instalments</li>
            <li>14-day free returns</li>
          </ul>
        </div>

        <nav className="gp-foot-col" aria-label="Shopping">
          <b>Shopping</b>
          <Link href="/retail/products?search=footwear">Footwear</Link>
          <Link href="/retail/products?search=beauty">Beauty</Link>
          <Link href="/retail/products?search=clothing">Clothing</Link>
          <Link href="/retail/products?sort=sale">Deals</Link>
          <Link href="/retail/dashboard/exchanges">Swap</Link>
          <Link href="/retail/advertise">Advertise</Link>
        </nav>

        <nav className="gp-foot-col" aria-label="Customer service">
          <b>Customer service</b>
          <Link href="/legal/contact">Contact us</Link>
          <Link href="/legal/delivery">Shipping</Link>
          <Link href="/legal/cancellation-and-refund">Returns &amp; exchanges</Link>
          <Link href="/legal/contact">FAQ</Link>
          <Link href="/retail/orders">My Orders</Link>
        </nav>

        <nav className="gp-foot-col" aria-label="Legal">
          <b>Legal</b>
          <Link href="/legal/distance-sales-contract">Distance sales agreement</Link>
          <Link href="/legal/kvkk">Privacy (KVKK)</Link>
          <Link href="/legal/kvkk">Cookies</Link>
        </nav>
      </div>

      <div className="gp-foot-mid">
        <form className="gp-foot-news" onSubmit={onSubscribe} noValidate>
          <label htmlFor="gpNewsEmail">
            <b>Deals and new arrivals by email</b>
            <span>Once a week at most. Unsubscribe any time.</span>
          </label>
          <div>
            <input
              id="gpNewsEmail"
              type="email"
              className="gp-c-input"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="gp-btn-dark">
              Subscribe
            </button>
          </div>
          {msg ? (
            <p className={`gp-news-msg ${msg.type}`} role="status">
              {msg.text}
            </p>
          ) : null}
        </form>

        <div className="gp-foot-sell">
          <b>Are you a shoemaker or a brand?</b>
          <span>Open an official store and reach buyers across Türkiye.</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link href="/retail/brands/register" className="gp-btn-line">
              Apply to sell on Gedikpascha →
            </Link>
            <Link href="/retail/advertise" className="gp-btn-line">
              Advertise products →
            </Link>
          </div>
        </div>
      </div>

      <div className="gp-foot-bot">
        <span>©2026 Gedikpascha — Shoes, beauty &amp; clothing marketplace</span>
        <span>Original products from verified brands</span>
      </div>
    </footer>
  );
}

/** Hidden while the shared storefront footer (SiteHeaderShell) is shown. */
export default function RetailFooter() {
  const siteChrome = useSiteChrome();
  if (siteChrome) return null;
  return <RetailFooterLegacy />;
}
