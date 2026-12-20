'use client';

import Link from 'next/link';
import SocialCard from '@/components/site/SocialCard';
import { useSiteChrome } from '@/components/site/site-chrome';
import '@/app/gp-world.css';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BadgeCheck, Heart, Loader2, MapPin, Star, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { sapi, errorMessage } from '@/lib/social2/api';
import { initials, money, placeLabel, rating, tCondition, tType } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { Listing, Person } from '@/lib/social2/types';
import { useSocial } from './SocialContext';

/* ---------------- Avatar ---------------- */

export function Avatar({
  person,
  src,
  name,
  size = 36,
  ring,
}: {
  person?: Pick<Person, 'avatar_url' | 'display_name'> | null;
  src?: string | null;
  name?: string | null;
  size?: number;
  ring?: 'story' | 'seen' | 'live' | null;
}) {
  const url = src ?? person?.avatar_url ?? null;
  const label = name ?? person?.display_name ?? '';
  const [failed, setFailed] = useState(false);
  const inner =
    url && !failed ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="g-av" src={url} alt="" width={size} height={size} style={{ width: size, height: size }} onError={() => setFailed(true)} />
    ) : (
      <span className="g-av" style={{ width: size, height: size, fontSize: Math.max(11, size * 0.36) }} aria-hidden>
        {label ? initials(label) : <User size={size * 0.5} />}
      </span>
    );
  if (!ring) return inner;
  return <span className={`g-av-ring ${ring === 'story' ? '' : ring}`} style={{ display: 'inline-flex' }}>{inner}</span>;
}

export function Verified({ size = 15 }: { size?: number }) {
  const { t } = useT();
  return <BadgeCheck size={size} className="g-verified" aria-label={t('Verified', 'Doğrulanmış')} />;
}

export function Stars({ value, count, size = 13 }: { value: number; count?: number; size?: number }) {
  const { locale } = useT();
  if (!value) return null;
  return (
    <span className="g-star">
      <Star size={size} />
      {rating(value, locale)}
      {count != null ? <span className="g-muted" style={{ fontWeight: 500 }}>({count})</span> : null}
    </span>
  );
}

/* ---------------- Modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size,
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'wide' | 'xwide';
  labelledBy?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { t } = useT();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setTimeout(() => ref.current?.querySelector<HTMLElement>('[data-autofocus], input, textarea, button')?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = o;
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open || typeof document === 'undefined') return null;
  const root = document.querySelector('.gs') ?? document.body;
  return createPortal(
    <div className="g-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`g-modal ${size ?? ''}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={ref}>
        {title !== undefined && (
          <div className="g-modal-head">
            <h2 id={labelledBy}>{title}</h2>
            <button className="g-icon-btn" onClick={onClose} aria-label={t('Close', 'Kapat')}>
              <X size={20} />
            </button>
          </div>
        )}
        <div className="g-modal-body">{children}</div>
        {footer && <div className="g-modal-foot">{footer}</div>}
      </div>
    </div>,
    root,
  );
}

/** Promise-based confirm dialog. */
export function useConfirm() {
  const [state, setState] = useState<{ title: string; body?: ReactNode; ok: string; danger?: boolean; resolve: (v: boolean) => void } | null>(null);
  const { t } = useT();
  const confirm = useCallback(
    (opts: { title: string; body?: ReactNode; ok?: string; danger?: boolean }) =>
      new Promise<boolean>((resolve) => setState({ ok: opts.ok ?? 'OK', ...opts, resolve })),
    [],
  );
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  const node = (
    <Modal
      open={Boolean(state)}
      onClose={() => close(false)}
      title={state?.title}
      footer={
        <>
          <button className="g-btn g-btn-soft" onClick={() => close(false)}>
            {t('Cancel', 'Vazgeç')}
          </button>
          <button className={`g-btn ${state?.danger ? 'g-btn-danger' : 'g-btn-ink'}`} onClick={() => close(true)} data-autofocus>
            {state?.ok}
          </button>
        </>
      }
    >
      <div className="g-muted" style={{ fontSize: 14.5 }}>{state?.body}</div>
    </Modal>
  );
  return { confirm, confirmNode: node };
}

/* ---------------- Popover menu ---------------- */

export function Menu({
  trigger,
  children,
  align = 'right',
  width,
}: {
  trigger: (props: { onClick: () => void; 'aria-expanded': boolean }) => ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: 'left' | 'right';
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      {trigger({ onClick: () => setOpen((v) => !v), 'aria-expanded': open })}
      {open && (
        <div className="g-menu" role="menu" style={{ top: 'calc(100% + 6px)', [align]: 0, width }} onClick={(e) => (e.target as HTMLElement).closest('a,button') && close()}>
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  );
}

/* ---------------- Small controls ---------------- */

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="g-switch" disabled={disabled} onClick={() => onChange(!checked)} />;
}

export function Spinner({ size = 20 }: { size?: number }) {
  return <span className="g-spinner" style={{ width: size, height: size }} role="status" aria-label="Loading" />;
}

export function BtnSpinner() {
  return <Loader2 size={16} className="g-spin-ico" style={{ animation: 'g-spin 0.7s linear infinite' }} />;
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="g-empty">
      <div className="g-empty-ico">{icon}</div>
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

export function Skeleton({ w = '100%', h = 14, r }: { w?: number | string; h?: number | string; r?: number }) {
  return <span className="g-skel" style={{ display: 'block', width: w, height: h, borderRadius: r }} />;
}

export function CardsSkeleton({ n = 10 }: { n?: number }) {
  return (
    <div className="g-grid-cards" aria-busy="true">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i}>
          <Skeleton h={0} />
          <span className="g-skel" style={{ display: 'block', aspectRatio: '4 / 5', borderRadius: 14 }} />
          <div style={{ paddingTop: 10, display: 'grid', gap: 6 }}>
            <Skeleton w="45%" h={16} />
            <Skeleton w="80%" />
            <Skeleton w="60%" h={12} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Product card ---------------- */

export function FavButton({ listing, onChange }: { listing: Listing; onChange?: (v: boolean) => void }) {
  const { requireAuth } = useSocial();
  const { t } = useT();
  // Local override after a tap; otherwise follow the listing data.
  const [override, setOn] = useState<boolean | null>(null);
  const on = override ?? listing.favourited;
  if (listing.is_mine) return null;
  return (
    <button
      className="g-pcard-fav"
      aria-pressed={on}
      aria-label={on ? t('Remove from favourites', 'Favorilerden çıkar') : t('Add to favourites', 'Favorilere ekle')}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!requireAuth()) return;
        setOn(!on);
        try {
          const r = await sapi.favourite(listing.id);
          setOn(r.favourited);
          onChange?.(r.favourited);
          if (r.favourited)
            toast.success(t('Added to favourites', 'Favorilere eklendi'), {
              description: t('We’ll tell you if the price drops.', 'Fiyat düşerse haber veririz.'),
              action: { label: t('Favourites', 'Favorilerim'), onClick: () => (window.location.href = '/social/account?s=favourites') },
            });
        } catch (err) {
          setOn(on);
          toast.error(errorMessage(err));
        }
      }}
    >
      <Heart size={17} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}

export function SellerLine({ listing }: { listing: Listing }) {
  const { t } = useT();
  if (listing.seller_hidden) {
    return (
      <div className="g-pcard-seller">
        <span className="g-av" style={{ width: 22, height: 22 }}>
          <User size={12} />
        </span>
        <span className="g-grow">{t('Seller', 'Satıcı')}</span>
        {listing.seller_rating?.avg ? <Stars value={listing.seller_rating.avg} /> : null}
      </div>
    );
  }
  if (!listing.seller) return null;
  return (
    <div className="g-pcard-seller">
      <Avatar person={listing.seller} size={22} />
      <span className="g-grow">@{listing.seller.username}</span>
      {listing.seller.is_verified && <Verified size={14} />}
      {listing.seller_rating?.avg ? <Stars value={listing.seller_rating.avg} /> : null}
    </div>
  );
}

/** New v4.15 listing card under the shared storefront chrome; the classic one elsewhere. */
export function ProductCard(props: Parameters<typeof ClassicListingCard>[0]) {
  const chrome = useSiteChrome();
  const { listing, href, extra, owner, badge, onFav } = props;
  if (!chrome || href || extra || owner || badge || onFav) return <ClassicListingCard {...props} />;
  return (
    <div className="gp-site gp-site--scope" data-world="s">
      <div className="gpw gpw-cell">
        <SocialCard listing={listing} />
      </div>
    </div>
  );
}

function ClassicListingCard({
  listing,
  href,
  showSeller = true,
  extra,
  onFav,
  owner = false,
  badge,
}: {
  listing: Listing;
  href?: string;
  showSeller?: boolean;
  extra?: ReactNode;
  onFav?: (v: boolean) => void;
  /** The owner's own view (My items): no heart, no "Your listing" tag. */
  owner?: boolean;
  /** Label drawn on the photo's top-left corner (e.g. the item's state in My items). */
  badge?: ReactNode;
}) {
  const { t, locale } = useT();
  const place = placeLabel(listing.place, locale);
  const meta = [listing.brand, listing.size, tCondition(listing.condition, locale)].filter(Boolean).join(' · ');
  const sold = listing.status === 'sold';
  return (
    <article className={`g-pcard ${sold ? 'sold' : ''}`}>
      <Link href={href ?? `/social/product/${listing.id}`} className="g-pcard-media" aria-label={listing.title}>
        {listing.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.images[0]} alt="" loading="lazy" />
        ) : null}
        {badge}
        {sold && !badge && <span className="g-pcard-tag dark">{t('Sold', 'Satıldı')}</span>}
        {!sold && listing.is_mine && !owner && <span className="g-pcard-tag">{t('Your listing', 'Senin ilanın')}</span>}
        {!sold && !listing.is_mine && listing.on_vacation && <span className="g-pcard-tag">{t('On holiday', 'Tatilde')}</span>}
      </Link>
      {!sold && !owner && <FavButton listing={listing} onChange={onFav} />}
      <Link href={href ?? `/social/product/${listing.id}`} className="g-pcard-body">
        <div className="g-price">
          {money(listing.price, locale)}
          {listing.compare_at_price ? <s>{money(listing.compare_at_price, locale)}</s> : null}
          {listing.discount_pct ? <span className="off">-%{listing.discount_pct}</span> : null}
        </div>
        <div className="g-pcard-title">{listing.title}</div>
        {meta && <div className="g-pcard-meta">{meta || tType(listing.type_name, locale)}</div>}
        {listing.is_exchangeable && listing.item_state !== 'swap' && (
          <div className="g-pcard-flags">
            <i />
            {t('Open to swap', 'Takasa açık')}
          </div>
        )}
        {(place || listing.hand_delivery) && (
          <div className="g-pcard-place">
            {place && (
              <>
                <MapPin size={12} />
                {place}
              </>
            )}
            {listing.hand_delivery && listing.place?.same_city && (
              <>
                {place ? ' · ' : ''}
                <b>{t('Hand delivery', 'Elden teslim')}</b>
              </>
            )}
          </div>
        )}
      </Link>
      {showSeller && <SellerLine listing={listing} />}
      {extra}
    </article>
  );
}

export function PersonLink({ person, children, className }: { person: Pick<Person, 'username'> | null; children: ReactNode; className?: string }) {
  if (!person) return <span className={className}>{children}</span>;
  return (
    <Link href={`/social/profile/${person.username}`} className={className}>
      {children}
    </Link>
  );
}

export function LoginWall({ title, body }: { title: string; body: string }) {
  const { t } = useT();
  return (
    <div className="g-card g-card-pad" style={{ textAlign: 'center', padding: 40, maxWidth: 'var(--content-max)' }}>
      <h2 className="g-section-title" style={{ fontSize: 20 }}>{title}</h2>
      <p className="g-muted" style={{ margin: '8px auto 18px', maxWidth: 420 }}>{body}</p>
      <div className="g-row" style={{ justifyContent: 'center' }}>
        <Link className="g-btn g-btn-ink" href={`/auth/login?redirect=${encodeURIComponent(typeof window !== 'undefined' ? location.pathname + location.search : '/social')}`}>
          {t('Log in', 'Giriş yap')}
        </Link>
        <Link className="g-btn g-btn-soft" href="/auth/signup">
          {t('Sign up', 'Kaydol')}
        </Link>
      </div>
    </div>
  );
}
