'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeftRight, Shirt, Sparkles, X } from 'lucide-react';
import { sapi } from '@/lib/social2/api';
import { money } from '@/lib/social2/format';
import { useData, useT } from '@/lib/social2/hooks';

type Slide = { img: string; title: string; sub?: string; href: string; cta: string };
type Highlight = { key: string; label: string; icon: React.ReactNode; slides: Slide[] };

const SLIDE_MS = 4000;

/**
 * Profile highlights (template: "Yeni gelenler", "Takas", "Kombinler").
 * Built from the person's own items and posts, so they stay up to date by themselves.
 */
export function Highlights({ username }: { username: string }) {
  const { t, locale } = useT();
  const { data: items } = useData(`hl-items:${username}`, () => sapi.profileItems(username));
  const { data: posts } = useData(`hl-posts:${username}`, () => sapi.profilePosts(username, 'posts'));
  const [open, setOpen] = useState<Highlight | null>(null);

  const forSale = (items?.items ?? []).filter((l) => l.images[0]);
  const swaps = forSale.filter((l) => l.is_exchangeable || l.item_state === 'swap' || l.item_state === 'sale_swap');
  const outfits = (posts?.items ?? []).filter((p) => p.media[0]?.url && p.media[0]?.type !== 'video');
  const listingSlide = (l: (typeof forSale)[number]): Slide => ({
    img: l.images[0],
    title: l.title,
    sub: money(l.price, locale),
    href: `/social/product/${l.id}`,
    cta: t('View item', 'Ürüne git'),
  });
  const list: Highlight[] = [
    { key: 'new', label: t('New in', 'Yeni gelenler'), icon: <Sparkles size={22} />, slides: forSale.slice(0, 8).map(listingSlide) },
    { key: 'swap', label: t('Swap', 'Takas'), icon: <ArrowLeftRight size={22} />, slides: swaps.slice(0, 8).map(listingSlide) },
    {
      key: 'outfits',
      label: t('Outfits', 'Kombinler'),
      icon: <Shirt size={22} />,
      slides: outfits.slice(0, 8).map((p) => ({
        img: p.media[0].url,
        title: p.caption?.slice(0, 90) || t('Post', 'Gönderi'),
        href: `/social/posts/${p.id}`,
        cta: t('Open post', 'Gönderiyi aç'),
      })),
    },
  ].filter((h) => h.slides.length > 0);

  if (!list.length) return null;
  return (
    <>
      <div className="g-hl-row" role="list">
        {list.map((h) => (
          <button key={h.key} role="listitem" className="g-hl" onClick={() => setOpen(h)}>
            <span className="g-hl-c">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {h.slides[0]?.img ? <img src={h.slides[0].img} alt="" /> : h.icon}
            </span>
            <span className="g-hl-l">{h.label}</span>
          </button>
        ))}
      </div>
      {open && <HighlightViewer key={open.key} h={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function HighlightViewer({ h, onClose }: { h: Highlight; onClose: () => void }) {
  const { t } = useT();
  const [i, setI] = useState(0);
  const slide = h.slides[i];
  // Auto-advance like a story; close after the last slide.
  useEffect(() => {
    const id = setTimeout(() => (i + 1 < h.slides.length ? setI(i + 1) : onClose()), SLIDE_MS);
    return () => clearTimeout(id);
  }, [i, h.slides.length, onClose]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setI((x) => Math.min(h.slides.length - 1, x + 1));
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [h.slides.length, onClose]);
  return (
    <div className="g-hl-view" role="dialog" aria-modal="true" aria-label={h.label} onClick={onClose}>
      <div className="g-hl-frame" onClick={(e) => e.stopPropagation()}>
        <div className="g-hl-bars">
          {h.slides.map((_, n) => (
            <i key={n}>
              <b className={n < i ? 'done' : n === i ? 'run' : ''} style={n === i ? { animationDuration: `${SLIDE_MS}ms` } : undefined} />
            </i>
          ))}
        </div>
        <div className="g-hl-head">
          <b>{h.label}</b>
          <button className="g-icon-btn" aria-label={t('Close', 'Kapat')} onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={slide.img} className="g-hl-img" src={slide.img} alt="" />
        <button className="g-hl-nav prev" aria-label={t('Previous', 'Önceki')} onClick={() => setI(Math.max(0, i - 1))} />
        <button className="g-hl-nav next" aria-label={t('Next', 'Sonraki')} onClick={() => (i + 1 < h.slides.length ? setI(i + 1) : onClose())} />
        <div className="g-hl-foot">
          <span className="g-grow" style={{ minWidth: 0 }}>
            <b className="g-ellipsis" style={{ display: 'block' }}>{slide.title}</b>
            {slide.sub && <small>{slide.sub}</small>}
          </span>
          <Link href={slide.href} className="g-btn g-btn-sm g-btn-ink" onClick={onClose}>
            {slide.cta}
          </Link>
        </div>
      </div>
    </div>
  );
}
