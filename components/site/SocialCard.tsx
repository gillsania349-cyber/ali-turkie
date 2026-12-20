'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type MouseEvent } from 'react';
import { ArrowLeftRight, Heart, MapPin, Star } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { ago, money, tCondition } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { Listing } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { Ph } from './world-home';

/**
 * Second-hand listing card in the v4.15 design: condition and swap badges,
 * favourite, size and place, price, "Make an offer" and "Buy", seller line.
 * Buying and offers use the same flows as the product page.
 */
export default function SocialCard({ listing: l }: { listing: Listing }) {
  const { t, locale } = useT();
  const router = useRouter();
  const { requireAuth } = useSocial();
  const [fav, setFav] = useState<boolean | null>(null);
  const on = fav ?? l.favourited;
  const href = `/social/product/${l.id}`;
  const swapOnly = l.item_state === 'swap';
  const sold = l.status !== 'active';

  const toggleFav = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!requireAuth()) return;
    setFav(!on);
    try {
      const r = await sapi.favourite(l.id);
      setFav(r.favourited);
      if (r.favourited) toast.success(t('Added to favourites', 'Favorilere eklendi'));
    } catch (err) {
      setFav(on);
      toast.error(errorMessage(err));
    }
  };

  const buy = () => {
    if (!requireAuth()) return;
    router.push(`/social/checkout?buy=${l.id}`);
  };

  const meta = [l.size ? (l.category === 'Ayakkabı' ? `${l.size} ${t('size', 'numara')}` : `${l.size} ${t('size', 'beden')}`) : null, l.place?.district || l.place?.city || null].filter(Boolean);
  const seller = l.seller_hidden ? null : l.seller;

  return (
    <article className="gpw-card" data-w="s">
      <div className="gpw-imgwrap">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          <Ph src={l.images?.[0]} alt={l.title} />
        </Link>
        <div className="gpw-badges">
          {l.condition ? <span className="gpw-bd">{tCondition(l.condition, locale)}</span> : null}
          {l.is_exchangeable ? (
            <span className="gpw-bd gpw-bd-s">
              <ArrowLeftRight size={12} />
              {t('Open to swap', 'Takasa açık')}
            </span>
          ) : null}
          {sold ? <span className="gpw-bd gpw-bd-dark">{t('Sold', 'Satıldı')}</span> : null}
        </div>
        {!l.is_mine ? (
          <button type="button" className={`gpw-fav${on ? ' on' : ''}`} aria-pressed={on} aria-label={on ? t('Remove from favourites', 'Favorilerden çıkar') : t('Add to favourites', 'Favorilere ekle')} onClick={toggleFav}>
            <Heart size={18} fill={on ? 'currentColor' : 'none'} />
          </button>
        ) : null}
      </div>
      <div className="gpw-cb">
        <Link href={href} className="gpw-nm">
          {l.brand ? <b>{l.brand} </b> : null}
          {l.title}
        </Link>
        {meta.length ? (
          <span className="gpw-meta" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {meta[0]}
            {meta[1] ? (
              <>
                {' · '}
                <MapPin size={12} />
                {meta[1]}
              </>
            ) : null}
          </span>
        ) : null}
        <span className="gpw-pr">
          {swapOnly ? (
            <strong>{t('Swap only', 'Sadece takas')}</strong>
          ) : (
            <>
              {l.compare_at_price && l.compare_at_price > l.price ? <s>{money(l.compare_at_price, locale)}</s> : null}
              <strong>{money(l.price, locale)}</strong>
              {l.allow_offers ? <small>{t('open to offers', 'pazarlık olur')}</small> : null}
            </>
          )}
        </span>
        {!l.is_mine && !sold ? (
          <span className="gpw-offer">
            {l.allow_offers || l.is_exchangeable ? (
              <Link className="gps-btn gps-btn-line" href={`${href}?${l.allow_offers && !swapOnly ? 'offer=1' : 'swap=1'}`}>
                {l.allow_offers && !swapOnly ? t('Make an offer', 'Teklif ver') : t('Offer a swap', 'Takas öner')}
              </Link>
            ) : null}
            {!swapOnly && l.for_sale && !l.on_vacation ? (
              <button type="button" className="gps-btn gps-btn-s" onClick={buy}>
                {t('Buy', 'Satın al')}
              </button>
            ) : null}
          </span>
        ) : null}
        <span className="gpw-seller">
          <span className="gpw-av">
            {seller?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={seller.avatar_url} alt="" />
            ) : (
              (seller?.username || '?').charAt(0).toUpperCase()
            )}
          </span>
          <b>{seller ? `@${seller.username}` : t('Private seller', 'Gizli satıcı')}</b>
          {l.seller_rating && l.seller_rating.count > 0 ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              <Star size={11} fill="#F2A516" color="#F2A516" />
              {l.seller_rating.avg.toFixed(1)}
            </span>
          ) : null}
          <span className="ago">{ago(l.created_at, locale)}</span>
        </span>
      </div>
    </article>
  );
}
