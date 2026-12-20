/* eslint-disable @next/next/no-img-element */
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { formatTry } from '@/lib/retail/occasions';
import { useWantsText } from '@/components/social2/SwapOfferModal';
import type { Listing } from '@/lib/social2/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

/**
 * Flyout shown when hovering the Swap icon in the retail sidebar:
 * the newest members' swap listings (same listings as Social › Takas).
 */
interface SwapHoverPanelProps {
  open: boolean;
  href: string;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onClose: () => void;
}

export default function SwapHoverPanel({ open, href, onMouseEnter, onMouseLeave, onClose }: SwapHoverPanelProps) {
  const wants = useWantsText();
  const [listings, setListings] = useState<Listing[] | null>(null);
  useEffect(() => {
    // Loaded the first time the panel opens.
    if (!open || listings) return;
    fetch(`${API_URL}/social/swap`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setListings([...(d?.matches ?? []), ...(d?.others ?? [])].slice(0, 4)))
      .catch(() => setListings([]));
  }, [open, listings]);

  return (
    <aside
      className={`gp-swap-bar${open ? ' show' : ''}`}
      aria-label="Swap"
      aria-hidden={!open}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="gp-swap-hdr">
        <h3>
          <i>⇄</i> Swap
        </h3>
        <button type="button" className="gp-swap-x" onClick={onClose} aria-label="Close" tabIndex={open ? 0 : -1}>
          ×
        </button>
      </div>
      <p className="gp-swap-sub">Things members want to swap. Every swap is checked by Gedikpascha.</p>

      {listings === null ? null : listings.length === 0 ? (
        <p className="gp-swap-sub">No swap listings yet.</p>
      ) : (
        listings.map((l) => (
          <Link key={l.id} href={`/social/product/${l.id}`} className="gp-swap-card" tabIndex={open ? 0 : -1} onClick={onClose}>
            <div className="gp-swap-top">
              {l.images?.[0] ? <img className="gp-swap-img" src={l.images[0]} alt="" loading="lazy" /> : null}
              <div>
                <div className="gp-swap-name">{l.title}</div>
                <div className="gp-swap-meta">
                  {[l.size && `Size ${l.size}`, l.condition, formatTry(Number(l.swap_value || l.price) || 0)].filter(Boolean).join(' · ')}
                </div>
              </div>
            </div>
            <div className="gp-swap-want">
              <span>Wants:</span>
              <em>{wants(l.swap_wants)}</em>
            </div>
          </Link>
        ))
      )}

      <Link href={href} className="gp-swap-all" tabIndex={open ? 0 : -1} onClick={onClose}>
        See all swap listings →
      </Link>
    </aside>
  );
}
