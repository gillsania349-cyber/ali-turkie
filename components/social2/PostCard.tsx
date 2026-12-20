'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, useRef, useState, type ReactNode } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Heart, Link2, MessageCircle, MoreHorizontal, Pin, Send, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { ago, compact, money } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { Comment, Post } from '@/lib/social2/types';
import { useSocial } from './SocialContext';
import { Avatar, Menu, Verified } from './ui';

export const TEXT_BG: Record<string, string> = {
  ink: 'linear-gradient(140deg, #1c2230, #39445c)',
  petrol: 'linear-gradient(140deg, #0e5a61, #2b8a8f)',
  brass: 'linear-gradient(140deg, #8a6420, #c9a34f)',
  brick: 'linear-gradient(140deg, #8f2a17, #c2553c)',
  plum: 'linear-gradient(135deg, #1f3b73, #5b3a8c)',
};

/** Caption with #tags and @mentions linked. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/([#@][\p{L}\p{N}_.]+)/gu);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('#') ? (
          <Link key={i} href={`/social/explore?tag=${encodeURIComponent(p.slice(1))}`} className="g-hash">
            {p}
          </Link>
        ) : p.startsWith('@') && p.length > 3 ? (
          <Link key={i} href={`/social/profile/${p.slice(1).replace(/\.$/, '')}`} className="g-hash">
            {p}
          </Link>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

export function Carousel({ media, alt, onDoubleClick, ratio = '4 / 5' }: { media: { url: string; type: string }[]; alt: string; onDoubleClick?: () => void; ratio?: string }) {
  const [i, setI] = useState(0);
  const { t } = useT();
  const ref = useRef<HTMLDivElement>(null);
  const go = (n: number) => {
    const next = Math.max(0, Math.min(media.length - 1, n));
    setI(next);
    ref.current?.scrollTo({ left: next * (ref.current?.clientWidth ?? 0), behavior: 'smooth' });
  };
  return (
    <div className="g-carousel" style={{ aspectRatio: ratio }} onDoubleClick={onDoubleClick}>
      <div
        className="g-carousel-track"
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget;
          setI(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
      >
        {media.map((m, k) =>
          m.type === 'video' ? (
            <video key={k} src={m.url} muted playsInline loop controls />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} src={m.url} alt={k === 0 ? alt : ''} loading="lazy" draggable={false} />
          ),
        )}
      </div>
      {media.length > 1 && (
        <>
          <span className="g-carousel-count">
            {i + 1}/{media.length}
          </span>
          {i > 0 && (
            <button className="g-carousel-arrow left" onClick={() => go(i - 1)} aria-label={t('Previous', 'Önceki')}>
              <ChevronLeft size={18} />
            </button>
          )}
          {i < media.length - 1 && (
            <button className="g-carousel-arrow right" onClick={() => go(i + 1)} aria-label={t('Next', 'Sonraki')}>
              <ChevronRight size={18} />
            </button>
          )}
          <div className="g-carousel-dots" aria-hidden>
            {media.map((_, k) => (
              <i key={k} className={k === i ? 'on' : ''} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function TaggedProducts({ post }: { post: Post }) {
  const { locale, t } = useT();
  if (!post.products.length) return null;
  return (
    <div className="g-tagged" aria-label={t('Items in this post', 'Gönderideki ürünler')}>
      {post.products.map((p) => (
        <Link key={p.id} href={`/social/product/${p.id}`} className="g-tagged-item">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.images[0]} alt="" />
          <span className="g-grow">
            <span className="g-ellipsis" style={{ display: 'block', fontWeight: 600 }}>{p.title}</span>
            <span className="g-small">
              <b>{money(p.price, locale)}</b>
              {p.status === 'sold' ? <span className="g-muted"> · {t('Sold', 'Satıldı')}</span> : null}
            </span>
          </span>
          <ChevronRight size={16} className="g-muted" />
        </Link>
      ))}
    </div>
  );
}

export function usePostActions(initial: Post, onChange?: (p: Post) => void) {
  const [post, setPost] = useState(initial);
  const { requireAuth } = useSocial();
  const update = (p: Post) => {
    setPost(p);
    onChange?.(p);
  };
  const like = async (force?: boolean) => {
    if (!requireAuth()) return;
    if (force && post.liked) return;
    const optimistic = { ...post, liked: !post.liked, likes_count: post.likes_count + (post.liked ? -1 : 1) };
    update(optimistic);
    try {
      const r = await sapi.like(post.id);
      update({ ...optimistic, liked: r.liked, likes_count: r.likes_count });
    } catch (e) {
      update(post);
      toast.error(errorMessage(e));
    }
  };
  const save = async () => {
    if (!requireAuth()) return;
    const optimistic = { ...post, saved: !post.saved };
    update(optimistic);
    try {
      const r = await sapi.save(post.id);
      update({ ...optimistic, saved: r.saved });
      if (r.saved) toast.success('✓', { description: 'Kaydedilenler · Saved' });
    } catch (e) {
      update(post);
      toast.error(errorMessage(e));
    }
  };
  return { post, setPost: update, like, save };
}

export function PostMenu({ post, onDeleted }: { post: Post; onDeleted?: () => void }) {
  const { t } = useT();
  return (
    <Menu
      trigger={(p) => (
        <button className="g-icon-btn" aria-label={t('More', 'Daha fazla')} {...p}>
          <MoreHorizontal size={20} />
        </button>
      )}
    >
      <button
        onClick={() => {
          void navigator.clipboard?.writeText(`${location.origin}/social?post=${post.id}`);
          toast.success(t('Link copied', 'Bağlantı kopyalandı'));
        }}
      >
        <Link2 size={17} /> {t('Copy link', 'Bağlantıyı kopyala')}
      </button>
      {post.author && (
        <Link href={`/social/profile/${post.author.username}`}>
          <Users size={17} /> {t('Go to profile', 'Profile git')}
        </Link>
      )}
      {post.is_mine && (
        <>
          <button
            onClick={async () => {
              await sapi.pinPost(post.id, !post.is_pinned);
              toast.success(post.is_pinned ? t('Unpinned', 'Sabitleme kaldırıldı') : t('Pinned to your profile', 'Profiline sabitlendi'));
            }}
          >
            <Pin size={17} /> {post.is_pinned ? t('Unpin', 'Sabitlemeyi kaldır') : t('Pin to profile', 'Profile sabitle')}
          </button>
          <hr />
          <button
            className="danger"
            onClick={async () => {
              await sapi.deletePost(post.id);
              toast.success(t('Post deleted', 'Gönderi silindi'));
              onDeleted?.();
            }}
          >
            <Trash2 size={17} /> {t('Delete', 'Sil')}
          </button>
        </>
      )}
    </Menu>
  );
}

export function LikesLine({ post }: { post: Post }) {
  const { t, locale } = useT();
  if (post.hide_likes) {
    return post.likes_count > 0 ? <div className="g-post-likes">{t('Liked by others', 'Başkaları beğendi')}</div> : null;
  }
  if (!post.likes_count) return null;
  return (
    <div className="g-post-likes">
      {compact(post.likes_count, locale)} {t(post.likes_count === 1 ? 'like' : 'likes', 'beğeni')}
    </div>
  );
}

export function CommentBox({ postId, onAdded, autoFocus, inputId }: { postId: string; onAdded: (c: Comment[]) => void; autoFocus?: boolean; inputId?: string }) {
  const { t } = useT();
  const { requireAuth } = useSocial();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!text.trim() || !requireAuth()) return;
    setBusy(true);
    try {
      const list = await sapi.addComment(postId, text.trim());
      setText('');
      onAdded(list);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="g-comment-box"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <input id={inputId} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('Add a comment…', 'Yorum ekle…')} aria-label={t('Add a comment', 'Yorum ekle')} autoFocus={autoFocus} maxLength={1000} />
      {text.trim() && (
        <button type="submit" className="g-text-btn" disabled={busy}>
          {t('Post', 'Paylaş')}
        </button>
      )}
    </form>
  );
}

export function PostCard({ post: initial, onOpen, onRemoved }: { post: Post; onOpen?: (p: Post) => void; onRemoved?: () => void }) {
  const { t, locale } = useT();
  const router = useRouter();
  const { post, setPost, like, save } = usePostActions(initial);
  const [expanded, setExpanded] = useState(false);
  const [burst, setBurst] = useState(false);
  const caption = post.kind === 'text' ? null : post.caption;
  const long = (caption?.length ?? 0) > 140;
  const open = () => (onOpen ? onOpen(post) : router.push(`/social?post=${post.id}`));

  const header: ReactNode = (
    <header className="g-post-head">
      <Link href={post.author ? `/social/profile/${post.author.username}` : '#'}>
        <Avatar person={post.author} size={40} />
      </Link>
      <div className="g-grow">
        <div className="g-row" style={{ gap: 5 }}>
          <Link href={post.author ? `/social/profile/${post.author.username}` : '#'} className="g-strong">
            {post.author?.username}
          </Link>
          {post.author?.is_verified && <Verified size={14} />}
        </div>
        <div className="g-post-sub">
          {post.location ? (
            <Link href={`/social/explore?place=${encodeURIComponent(post.location)}`}>{post.location}</Link>
          ) : null}
          {post.location ? ' · ' : ''}
          {ago(post.created_at, locale)}
          {post.visibility === 'followers' ? ` · ${t('Followers', 'Takipçiler')}` : ''}
        </div>
      </div>
      <PostMenu post={post} onDeleted={onRemoved} />
    </header>
  );

  return (
    <article className="g-post">
      {header}
      {post.kind === 'text' ? (
        <button
          className="g-post-text"
          style={{ background: TEXT_BG[post.text_bg || 'ink'] || TEXT_BG.ink }}
          onDoubleClick={() => {
            void like(true);
            setBurst(true);
            setTimeout(() => setBurst(false), 700);
          }}
          onClick={open}
        >
          <span>{post.caption}</span>
        </button>
      ) : (
        <div className="g-post-media">
          <Carousel
            media={post.media.length ? post.media : [{ url: '', type: 'image' }]}
            alt={post.caption || ''}
            onDoubleClick={() => {
              void like(true);
              setBurst(true);
              setTimeout(() => setBurst(false), 700);
            }}
          />
          {burst && (
            <span className="g-like-burst" aria-hidden>
              <Heart size={88} fill="#fff" />
            </span>
          )}
        </div>
      )}
      <div className="g-post-actions">
        <button className={post.liked ? 'on' : ''} onClick={() => void like()} aria-pressed={post.liked} aria-label={t('Like', 'Beğen')}>
          <Heart size={24} fill={post.liked ? 'currentColor' : 'none'} />
        </button>
        {post.comments_enabled && (
          <button onClick={open} aria-label={t('Comment', 'Yorum yap')}>
            <MessageCircle size={24} />
          </button>
        )}
        <button
          onClick={() => {
            void navigator.clipboard?.writeText(`${location.origin}/social?post=${post.id}`);
            toast.success(t('Link copied', 'Bağlantı kopyalandı'));
          }}
          aria-label={t('Share', 'Paylaş')}
        >
          <Send size={22} />
        </button>
        <button className={`save ${post.saved ? 'on-save' : ''}`} onClick={() => void save()} aria-pressed={post.saved} aria-label={t('Save', 'Kaydet')}>
          <Bookmark size={23} fill={post.saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <LikesLine post={post} />
      {caption && (
        <p className="g-post-caption">
          <Link href={`/social/profile/${post.author?.username}`} className="g-strong">
            {post.author?.username}
          </Link>{' '}
          {long && !expanded ? (
            <>
              <RichText text={caption.slice(0, 130).trimEnd()} />…{' '}
              <button className="g-muted" onClick={() => setExpanded(true)}>
                {t('more', 'devamı')}
              </button>
            </>
          ) : (
            <RichText text={caption} />
          )}
        </p>
      )}
      <TaggedProducts post={post} />
      {post.comments_count > 2 && (
        <button className="g-post-more-comments" onClick={open}>
          {t(`View all ${post.comments_count} comments`, `${post.comments_count} yorumun tümünü gör`)}
        </button>
      )}
      {post.comments_preview.map((c) => (
        <p key={c.id} className="g-post-comment">
          <Link href={`/social/profile/${c.author?.username}`} className="g-strong">
            {c.author?.username}
          </Link>{' '}
          <RichText text={c.body} />
        </p>
      ))}
      {post.comments_enabled && (
        <CommentBox
          postId={post.id}
          onAdded={(list) =>
            setPost({
              ...post,
              comments_count: list.length,
              comments_preview: list.slice(-2).map((c) => ({ id: c.id, body: c.body, author: c.author })),
            })
          }
        />
      )}
    </article>
  );
}
