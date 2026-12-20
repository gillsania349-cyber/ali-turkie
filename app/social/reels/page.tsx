'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, Clapperboard, Heart, MessageCircle, Send, ShoppingBag, Volume2, VolumeX } from 'lucide-react';
import { toast } from 'sonner';
import { sapi } from '@/lib/social2/api';
import { ago, compact, money } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { Comment, Post } from '@/lib/social2/types';
import { DiscoverTabs } from '@/components/social2/DiscoverTabs';
import { CommentBox, RichText, usePostActions } from '@/components/social2/PostCard';
import { useSocial } from '@/components/social2/SocialContext';
import { Avatar, Empty, Spinner, Verified } from '@/components/social2/ui';

function Reel({ post: initial, active, muted, onMute, onComments }: { post: Post; active: boolean; muted: boolean; onMute: () => void; onComments: () => void }) {
  const { t, locale } = useT();
  const { post, like, save } = usePostActions(initial);
  const video = useRef<HTMLVideoElement>(null);
  const src = post.video_url || post.media.find((m) => m.type === 'video')?.url || null;
  const poster = post.media.find((m) => m.type !== 'video')?.url;
  useEffect(() => {
    if (!video.current) return;
    if (active) void video.current.play().catch(() => {});
    else video.current.pause();
  }, [active]);
  const product = post.products[0];
  return (
    <section className={`g-reel ${active ? 'active' : ''}`} data-id={post.id}>
      <div className="g-reel-frame" onDoubleClick={() => void like(true)}>
        {src ? (
          <video ref={video} src={src} poster={poster} loop playsInline muted={muted} className="g-reel-media" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt="" className="g-reel-media kenburns" />
        )}
        <div className="g-reel-shade" />
        {post.is_shopping && (
          <span className="g-reel-label">
            <ShoppingBag size={13} /> {t('Shopping', 'Alışveriş')}
          </span>
        )}
        {src && (
          <button className="g-reel-mute" onClick={onMute} aria-label={muted ? t('Unmute', 'Sesi aç') : t('Mute', 'Sesi kapat')}>
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        )}
        <div className="g-reel-info">
          <Link href={`/social/profile/${post.author?.username}`} className="g-row" style={{ gap: 8 }}>
            <Avatar person={post.author} size={34} />
            <b>{post.author?.username}</b>
            {post.author?.is_verified && <Verified size={14} />}
            <span style={{ opacity: 0.8, fontSize: 13 }}>· {ago(post.created_at, locale)}</span>
          </Link>
          {post.caption && (
            <p className="g-reel-caption">
              <RichText text={post.caption} />
            </p>
          )}
          {product && (
            <Link href={`/social/product/${product.id}`} className="g-reel-product">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.images[0]} alt="" />
              <span className="g-grow" style={{ minWidth: 0 }}>
                <span className="g-ellipsis" style={{ display: 'block', fontWeight: 650 }}>{product.title}</span>
                <b>{money(product.price, locale)}</b>
              </span>
              <span className="g-btn g-btn-sm g-reel-buy">{t('View', 'İncele')}</span>
            </Link>
          )}
        </div>
      </div>
      <div className="g-reel-actions">
        <button onClick={() => void like()} className={post.liked ? 'on' : ''} aria-pressed={post.liked} aria-label={t('Like', 'Beğen')}>
          <span>
            <Heart size={24} fill={post.liked ? 'currentColor' : 'none'} />
          </span>
          {!post.hide_likes && compact(post.likes_count, locale)}
        </button>
        <button onClick={onComments} aria-label={t('Comments', 'Yorumlar')}>
          <span>
            <MessageCircle size={24} />
          </span>
          {compact(post.comments_count, locale)}
        </button>
        <button
          onClick={() => {
            void navigator.clipboard?.writeText(`${location.origin}/social?post=${post.id}`);
            toast.success(t('Link copied', 'Bağlantı kopyalandı'));
          }}
          aria-label={t('Share', 'Paylaş')}
        >
          <span>
            <Send size={22} />
          </span>
          {t('Share', 'Paylaş')}
        </button>
        <button onClick={() => void save()} className={post.saved ? 'on-save' : ''} aria-pressed={post.saved} aria-label={t('Save', 'Kaydet')}>
          <span>
            <Bookmark size={22} fill={post.saved ? 'currentColor' : 'none'} />
          </span>
          {t('Save', 'Kaydet')}
        </button>
      </div>
    </section>
  );
}

function SidePanel({ post }: { post: Post | null }) {
  if (!post) return null;
  return <SidePanelFor key={post.id} post={post} />;
}

function SidePanelFor({ post }: { post: Post }) {
  const { t, locale } = useT();
  const [tab, setTab] = useState<'product' | 'comments'>(post.is_shopping ? 'product' : 'comments');
  const [comments, setComments] = useState<Comment[] | null>(null);
  useEffect(() => {
    sapi.comments(post.id).then(setComments).catch(() => setComments([]));
  }, [post.id]);
  const product = post.products[0];
  return (
    <aside className="g-reel-panel">
      <div className="g-tabs">
        {product && (
          <button role="tab" aria-selected={tab === 'product'} onClick={() => setTab('product')}>
            {t('Item', 'Ürün')}
          </button>
        )}
        <button role="tab" aria-selected={tab === 'comments'} onClick={() => setTab('comments')}>
          {t('Comments', 'Yorumlar')} <small className="g-muted">{post.comments_count}</small>
        </button>
      </div>
      {tab === 'product' && product ? (
        <div style={{ padding: '14px 2px' }}>
          <Link href={`/social/product/${product.id}`} className="g-reel-panel-product">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={product.images[0]} alt="" />
          </Link>
          <h3 style={{ fontSize: 17, fontWeight: 750, marginTop: 12 }}>{product.title}</h3>
          <div className="g-price" style={{ fontSize: 20, margin: '6px 0 12px' }}>
            {money(product.price, locale)}
            {product.compare_at_price ? <s>{money(product.compare_at_price, locale)}</s> : null}
          </div>
          <Link className="g-btn g-btn-ink g-btn-block" href={`/social/product/${product.id}`}>
            {t('View item', 'Ürünü incele')}
          </Link>
        </div>
      ) : (
        <div className="g-reel-comments">
          {!post.is_shopping && <p className="g-note" style={{ marginBottom: 12 }}>{t('No items are sold in this video.', 'Bu videoda satılan ürün yok.')}</p>}
          {comments === null ? (
            <div style={{ display: 'grid', placeItems: 'center', padding: 20 }}>
              <Spinner />
            </div>
          ) : comments.length === 0 ? (
            <p className="g-muted g-small">{t('No comments yet.', 'Henüz yorum yok.')}</p>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="g-pm-row">
                <Avatar person={c.author} size={30} />
                <p>
                  <b>{c.author?.username}</b> {c.body}
                  <span className="g-pm-time">{ago(c.created_at, locale)}</span>
                </p>
              </div>
            ))
          )}
          <CommentBox postId={post.id} onAdded={setComments} />
        </div>
      )}
    </aside>
  );
}

type ReelFeed = 'for_you' | 'following';

export default function ReelsPage() {
  const [filter, setFilter] = useState('all');
  const [feedTab, setFeedTab] = useState<ReelFeed>('for_you');
  const { me } = useSocial();
  return <ReelsFor key={`${filter}:${feedTab}:${me?.id ?? ''}`} filter={filter} setFilter={setFilter} feedTab={feedTab} setFeedTab={setFeedTab} />;
}

function ReelsFor({
  filter,
  setFilter,
  feedTab,
  setFeedTab,
}: {
  filter: string;
  setFilter: (f: string) => void;
  feedTab: ReelFeed;
  setFeedTab: (f: ReelFeed) => void;
}) {
  const { t } = useT();
  const { requireAuth } = useSocial();
  const [items, setItems] = useState<Post[] | null>(null);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [mobileComments, setMobileComments] = useState(false);
  const feed = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sapi
      .reels(filter, feedTab === 'following' ? 'following' : undefined)
      .then((r) => setItems(r.items))
      .catch(() => setItems([]));
  }, [filter, feedTab]);

  useEffect(() => {
    const root = feed.current;
    if (!root || !items) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      { root, threshold: 0.6 },
    );
    root.querySelectorAll<HTMLElement>('[data-index]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  const go = (n: number) => {
    const root = feed.current;
    if (!root || !items) return;
    const i = Math.max(0, Math.min(items.length - 1, n));
    root.querySelector<HTMLElement>(`[data-index="${i}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        go(active + 1);
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        go(active - 1);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return (
    <div className="g-reels-page">
      <div className="g-reels-top">
        <DiscoverTabs />
        <div className="g-tabs g-reels-feedtabs" role="tablist">
          <button role="tab" aria-selected={feedTab === 'for_you'} onClick={() => setFeedTab('for_you')}>
            {t('For you', 'Sana özel')}
          </button>
          <button role="tab" aria-selected={feedTab === 'following'} onClick={() => requireAuth() && setFeedTab('following')}>
            {t('Following', 'Takip ettiklerin')}
          </button>
        </div>
        <div className="g-chips">
          {[
            ['all', t('All', 'Tümü')],
            ['personal', t('Shares', 'Paylaşımlar')],
            ['shopping', t('Shopping', 'Alışveriş')],
          ].map(([k, label]) => (
            <button key={k} className={`g-chip ${filter === k ? 'on' : ''}`} style={{ height: 30 }} onClick={() => setFilter(k)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {items === null ? (
        <div style={{ display: 'grid', placeItems: 'center', height: '60vh' }}>
          <Spinner size={28} />
        </div>
      ) : items.length === 0 ? (
        <Empty
          icon={<Clapperboard size={26} />}
          title={feedTab === 'following' ? t('No reels from people you follow yet', 'Takip ettiklerinden henüz reel yok') : t('No reels yet', 'Henüz reel yok')}
          action={
            feedTab === 'following' ? (
              <button className="g-btn g-btn-soft" onClick={() => setFeedTab('for_you')}>
                {t('See reels for you', 'Sana özel reels’e bak')}
              </button>
            ) : (
              <Link className="g-btn g-btn-ink" href="/social/create?type=reel">
                {t('Share a reel', 'Reel paylaş')}
              </Link>
            )
          }
        />
      ) : (
        <div className="g-reels-body">
          <div className="g-reels-feed" ref={feed}>
            {items.map((p, i) => (
              <div key={p.id} data-index={i} className="g-reel-slot">
                <Reel post={p} active={i === active} muted={muted} onMute={() => setMuted(!muted)} onComments={() => setMobileComments(true)} />
              </div>
            ))}
          </div>
          <div className="g-reels-nav">
            <button onClick={() => go(active - 1)} disabled={active === 0} aria-label={t('Previous', 'Önceki')}>
              <ChevronUp size={20} />
            </button>
            <button onClick={() => go(active + 1)} disabled={active >= items.length - 1} aria-label={t('Next', 'Sonraki')}>
              <ChevronDown size={20} />
            </button>
          </div>
          <SidePanel post={items[active] ?? null} />
        </div>
      )}
      {mobileComments && items?.[active] && (
        <div className="g-overlay" onMouseDown={(e) => e.target === e.currentTarget && setMobileComments(false)}>
          <div className="g-modal" style={{ height: '70vh' }}>
            <SidePanel post={items[active]} />
          </div>
        </div>
      )}
    </div>
  );
}
