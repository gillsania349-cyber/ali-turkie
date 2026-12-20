'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Heart, MessageCircle, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { sapi } from '@/lib/social2/api';
import { ago } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { Comment, Post } from '@/lib/social2/types';
import { Carousel, CommentBox, LikesLine, PostMenu, RichText, TaggedProducts, TEXT_BG, usePostActions } from './PostCard';
import { Avatar, Spinner, Verified } from './ui';

function Inner({ post: initial, onClose, onPrev, onNext }: { post: Post; onClose: () => void; onPrev?: () => void; onNext?: () => void }) {
  const { t, locale } = useT();
  const { post, setPost, like, save } = usePostActions(initial);
  const [comments, setComments] = useState<Comment[] | null>(null);
  useEffect(() => {
    let alive = true;
    sapi.comments(initial.id).then((c) => alive && setComments(c)).catch(() => alive && setComments([]));
    return () => {
      alive = false;
    };
  }, [initial.id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft') onPrev?.();
      if (e.key === 'ArrowRight') onNext?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onPrev, onNext]);

  return (
    <div className="g-pm">
      <div className="g-pm-media">
        {post.kind === 'text' ? (
          <div className="g-post-text static" style={{ background: TEXT_BG[post.text_bg || 'ink'] }}>
            <span>{post.caption}</span>
          </div>
        ) : (
          <Carousel media={post.media} alt={post.caption || ''} ratio="auto" onDoubleClick={() => void like(true)} />
        )}
      </div>
      <div className="g-pm-side">
        <header className="g-post-head" style={{ padding: '14px 14px 12px', borderBottom: '1px solid var(--border)' }}>
          <Link href={`/social/profile/${post.author?.username}`} onClick={onClose}>
            <Avatar person={post.author} size={38} />
          </Link>
          <div className="g-grow">
            <div className="g-row" style={{ gap: 5 }}>
              <Link href={`/social/profile/${post.author?.username}`} className="g-strong" onClick={onClose}>
                {post.author?.username}
              </Link>
              {post.author?.is_verified && <Verified size={14} />}
            </div>
            {post.location && <div className="g-post-sub">{post.location}</div>}
          </div>
          <PostMenu post={post} onDeleted={onClose} />
        </header>
        <div className="g-pm-scroll">
          {post.caption && post.kind !== 'text' && (
            <div className="g-pm-row">
              <Avatar person={post.author} size={32} />
              <p>
                <b>{post.author?.username}</b> <RichText text={post.caption} />
                <span className="g-pm-time">{ago(post.created_at, locale)}</span>
              </p>
            </div>
          )}
          <TaggedProducts post={post} />
          {comments === null ? (
            <div style={{ padding: 20, display: 'grid', placeItems: 'center' }}>
              <Spinner />
            </div>
          ) : comments.length === 0 ? (
            <p className="g-muted g-small" style={{ padding: '16px 4px' }}>
              {post.comments_enabled ? t('No comments yet. Start the conversation.', 'Henüz yorum yok. İlk yorumu sen yaz.') : t('Comments are off.', 'Yorumlar kapalı.')}
            </p>
          ) : (
            comments.map((c) => (
              <div className="g-pm-row" key={c.id}>
                <Link href={`/social/profile/${c.author?.username}`} onClick={onClose}>
                  <Avatar person={c.author} size={32} />
                </Link>
                <p>
                  <b>{c.author?.username}</b> <RichText text={c.body} />
                  <span className="g-pm-time">{ago(c.created_at, locale)}</span>
                </p>
              </div>
            ))
          )}
        </div>
        <div className="g-pm-foot">
          <div className="g-post-actions" style={{ padding: '6px 6px 0' }}>
            <button className={post.liked ? 'on' : ''} onClick={() => void like()} aria-pressed={post.liked} aria-label={t('Like', 'Beğen')}>
              <Heart size={24} fill={post.liked ? 'currentColor' : 'none'} />
            </button>
            <button aria-label={t('Comment', 'Yorum')} onClick={() => document.getElementById('g-pm-comment')?.focus()}>
              <MessageCircle size={24} />
            </button>
            <button
              aria-label={t('Share', 'Paylaş')}
              onClick={() => {
                void navigator.clipboard?.writeText(`${location.origin}/social?post=${post.id}`);
                toast.success(t('Link copied', 'Bağlantı kopyalandı'));
              }}
            >
              <Send size={22} />
            </button>
            <button className={`save ${post.saved ? 'on-save' : ''}`} onClick={() => void save()} aria-pressed={post.saved} aria-label={t('Save', 'Kaydet')}>
              <Bookmark size={23} fill={post.saved ? 'currentColor' : 'none'} />
            </button>
          </div>
          <LikesLine post={post} />
          <div className="g-post-sub" style={{ padding: '2px 14px 8px' }}>{ago(post.created_at, locale)}</div>
          {post.comments_enabled && (
            <div>
              <CommentBox
                inputId="g-pm-comment"
                postId={post.id}
                onAdded={(list) => {
                  setComments(list);
                  setPost({ ...post, comments_count: list.length });
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Instagram-desktop style post window. Arrows (or ← →) move through `list`. */
export function PostModal({ postId, list, onClose, onNavigate }: { postId: string | null; list?: Post[]; onClose: () => void; onNavigate?: (id: string) => void }) {
  const { t } = useT();
  // Posts already on the page open instantly; others are fetched by id.
  const local = postId ? list?.find((p) => p.id === postId) : undefined;
  const [fetched, setFetched] = useState<{ id: string; post: Post | null } | null>(null);
  useEffect(() => {
    if (!postId || local) return;
    let alive = true;
    sapi
      .post(postId)
      .then((p) => alive && setFetched({ id: postId, post: p }))
      .catch(() => alive && setFetched({ id: postId, post: null }));
    return () => {
      alive = false;
    };
  }, [postId, local]);
  const post = local ?? (fetched?.id === postId ? fetched.post : null);
  const missing = !local && fetched?.id === postId && fetched.post === null;
  useEffect(() => {
    if (!postId) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = o;
    };
  }, [postId, onClose]);
  if (!postId) return null;
  const idx = list ? list.findIndex((p) => p.id === postId) : -1;
  const prev = idx > 0 ? () => onNavigate?.(list![idx - 1].id) : undefined;
  const next = idx >= 0 && idx < (list?.length ?? 0) - 1 ? () => onNavigate?.(list![idx + 1].id) : undefined;
  return (
    <div className="g-overlay g-pm-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <button className="g-pm-close" onClick={onClose} aria-label={t('Close', 'Kapat')}>
        <X size={26} />
      </button>
      {prev && (
        <button className="g-pm-nav left" onClick={prev} aria-label={t('Previous post', 'Önceki gönderi')}>
          <ChevronLeft size={22} />
        </button>
      )}
      {next && (
        <button className="g-pm-nav right" onClick={next} aria-label={t('Next post', 'Sonraki gönderi')}>
          <ChevronRight size={22} />
        </button>
      )}
      <div role="dialog" aria-modal="true" aria-label={t('Post', 'Gönderi')}>
        {missing ? (
          <div className="g-modal" style={{ padding: 30, textAlign: 'center' }}>
            {t('This post isn’t available.', 'Bu gönderi görüntülenemiyor.')}
          </div>
        ) : post ? (
          <Inner key={post.id} post={post} onClose={onClose} onPrev={prev} onNext={next} />
        ) : (
          <div style={{ display: 'grid', placeItems: 'center', width: 120, height: 120 }}>
            <Spinner size={30} />
          </div>
        )}
      </div>
    </div>
  );
}
