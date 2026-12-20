'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, MessageCircle, Pause, Play, Plus, Send, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { ago, money } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { StoryComment, StoryGroup } from '@/lib/social2/types';
import { useSocial } from './SocialContext';
import { Avatar } from './ui';

const STORY_MS = 5000;

type StoryPatch = Partial<Pick<StoryGroup['stories'][number], 'seen' | 'liked' | 'like_count' | 'comment_count'>>;

/** Applies a change to one story inside the groups list (seen, like, comment count). */
export function patchStory(groups: StoryGroup[], id: string, patch: StoryPatch): StoryGroup[] {
  return groups.map((g) => {
    if (!g.stories.some((s) => s.id === id)) return g;
    const stories = g.stories.map((s) => (s.id === id ? { ...s, ...patch } : s));
    return { ...g, stories, all_seen: stories.every((s) => s.seen) };
  });
}

export function StoryViewer({
  groups,
  start,
  onClose,
  onPatch,
}: {
  groups: StoryGroup[];
  start: number;
  onClose: () => void;
  onPatch: (storyId: string, patch: StoryPatch) => void;
}) {
  const { t, locale } = useT();
  const { me, requireAuth } = useSocial();
  // Comments: the sheet, its list, and the text being written. Writing or reading pauses the story.
  const [sheet, setSheet] = useState(false);
  const [comments, setComments] = useState<StoryComment[] | null>(null);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const [g, setG] = useState(start);
  const [s, setS] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const raf = useRef<number | null>(null);
  const startAt = useRef(0);
  const elapsed = useRef(0);
  const group = groups[g];
  const story = group?.stories[s];

  const restart = () => {
    elapsed.current = 0;
    setProgress(0);
  };
  const next = () => {
    if (!group) return;
    restart();
    if (s < group.stories.length - 1) setS(s + 1);
    else if (g < groups.length - 1) {
      setG(g + 1);
      setS(0);
    } else onClose();
  };
  const prev = () => {
    restart();
    if (s > 0) setS(s - 1);
    else if (g > 0) {
      setG(g - 1);
      setS(0);
    }
  };

  useEffect(() => {
    if (!story) return;
    if (me && !story.seen) {
      void sapi.seeStory(story.id).catch(() => {});
      onPatch(story.id, { seen: true });
    }
    // A new story starts with its comment sheet closed and nothing typed.
    setSheet(false);
    setComments(null);
    setDraft('');
  }, [g, s]); // eslint-disable-line react-hooks/exhaustive-deps

  const held = paused || sheet || typing;

  useEffect(() => {
    if (!story || held) return;
    startAt.current = performance.now() - elapsed.current;
    const tick = (now: number) => {
      elapsed.current = now - startAt.current;
      const p = Math.min(1, elapsed.current / STORY_MS);
      setProgress(p);
      if (p >= 1) next();
      else raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [g, s, held]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // While typing a comment, the keys belong to the text box.
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') (el as HTMLInputElement).blur();
        return;
      }
      if (e.key === 'Escape') {
        if (sheet) setSheet(false);
        else onClose();
        return;
      }
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    document.addEventListener('keydown', onKey);
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = o;
    };
  });

  const loadComments = async () => {
    if (!story) return;
    try {
      setComments(await sapi.storyComments(story.id));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const toggleLike = async () => {
    if (!story || !requireAuth()) return;
    const liked = !story.liked;
    onPatch(story.id, { liked, like_count: Math.max(0, story.like_count + (liked ? 1 : -1)) });
    try {
      const r = await sapi.likeStory(story.id, liked);
      onPatch(story.id, { liked: r.liked, like_count: r.like_count });
    } catch (e) {
      onPatch(story.id, { liked: story.liked, like_count: story.like_count });
      toast.error(errorMessage(e));
    }
  };

  const openSheet = () => {
    setSheet(true);
    if (comments === null) void loadComments();
  };

  const send = async () => {
    const text = draft.trim();
    if (!story || !text || sending || !requireAuth()) return;
    setSending(true);
    try {
      const list = await sapi.commentStory(story.id, text);
      setComments(list);
      setDraft('');
      onPatch(story.id, { comment_count: list.length });
      setSheet(true);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const remove = async (id: string) => {
    if (!story) return;
    try {
      const list = await sapi.deleteStoryComment(id);
      setComments(list);
      onPatch(story.id, { comment_count: list.length });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (!group || !story) return null;
  return (
    <div className="g-story-overlay" role="dialog" aria-modal="true" aria-label={t('Story', 'Hikâye')}>
      <button className="g-pm-close" onClick={onClose} aria-label={t('Close', 'Kapat')}>
        <X size={26} />
      </button>
      <div className="g-story">
        <div className="g-story-bars">
          {group.stories.map((x, i) => (
            <i key={x.id}>
              <b style={{ width: `${i < s ? 100 : i === s ? progress * 100 : 0}%` }} />
            </i>
          ))}
        </div>
        <div className="g-story-head">
          <Link href={`/social/profile/${group.user.username}`} onClick={onClose} className="g-row">
            <Avatar person={group.user} size={32} />
            <b>{group.user.username}</b>
            <span style={{ opacity: 0.75 }}>{ago(story.created_at, locale)}</span>
          </Link>
          <button onClick={() => setPaused((p) => !p)} aria-label={held ? t('Play', 'Oynat') : t('Pause', 'Duraklat')}>
            {held ? <Play size={18} /> : <Pause size={18} />}
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={story.media_url} alt="" className="g-story-img" />
        <button className="g-story-zone left" onClick={prev} aria-label={t('Previous', 'Önceki')} />
        <button className="g-story-zone right" onClick={next} aria-label={t('Next', 'Sonraki')} />
        {story.caption && <div className="g-story-caption">{story.caption}</div>}
        {story.product && (
          <Link href={`/social/product/${story.product.id}`} className="g-story-product" onClick={onClose}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={story.product.images[0]} alt="" />
            <span className="g-grow">
              <b className="g-ellipsis" style={{ display: 'block' }}>{story.product.title}</b>
              {money(story.product.price, locale)}
            </span>
            <span className="g-btn g-btn-sm g-btn-ink">{t('View', 'İncele')}</span>
          </Link>
        )}

        {/* comment box, like and comment count, Instagram-style */}
        <form
          className="g-story-actions"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <input
            className="g-story-input"
            value={draft}
            maxLength={500}
            placeholder={group.is_me ? t('Reply to comments…', 'Yorumlara yanıt ver…') : t(`Comment on ${group.user.username}'s story…`, `${group.user.username} hikâyesine yorum yap…`)}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => {
              if (!me) {
                (document.activeElement as HTMLElement | null)?.blur();
                requireAuth();
                return;
              }
              setTyping(true);
            }}
            onBlur={() => setTyping(false)}
            aria-label={t('Write a comment', 'Yorum yaz')}
          />
          {draft.trim() ? (
            <button type="submit" className="g-story-act" disabled={sending} aria-label={t('Send', 'Gönder')}>
              <Send size={22} />
            </button>
          ) : (
            <>
              <button
                type="button"
                className={`g-story-act${story.liked ? ' is-liked' : ''}`}
                onClick={() => void toggleLike()}
                aria-pressed={story.liked}
                aria-label={story.liked ? t('Unlike', 'Beğenmekten vazgeç') : t('Like', 'Beğen')}
              >
                <Heart size={24} fill={story.liked ? 'currentColor' : 'none'} />
                {story.like_count > 0 && <small>{story.like_count}</small>}
              </button>
              <button type="button" className="g-story-act" onClick={openSheet} aria-label={t('Comments', 'Yorumlar')}>
                <MessageCircle size={24} />
                {story.comment_count > 0 && <small>{story.comment_count}</small>}
              </button>
            </>
          )}
        </form>

        {sheet && (
          <div className="g-story-sheet" role="dialog" aria-label={t('Comments', 'Yorumlar')}>
            <div className="g-story-sheet-h">
              <b>
                {t('Comments', 'Yorumlar')}
                {story.comment_count > 0 ? ` · ${story.comment_count}` : ''}
              </b>
              <button type="button" onClick={() => setSheet(false)} aria-label={t('Close comments', 'Yorumları kapat')}>
                <X size={20} />
              </button>
            </div>
            <div className="g-story-sheet-list">
              {comments === null ? (
                <p className="g-story-sheet-empty">{t('Loading…', 'Yükleniyor…')}</p>
              ) : comments.length === 0 ? (
                <p className="g-story-sheet-empty">{t('No comments yet. Be the first.', 'Henüz yorum yok. İlk yorumu sen yap.')}</p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="g-story-cm">
                    <Avatar person={c.author} size={30} />
                    <div className="g-grow" style={{ minWidth: 0 }}>
                      <b>{c.author?.username}</b> <span className="g-story-cm-t">{ago(c.created_at, locale)}</span>
                      <p>{c.body}</p>
                    </div>
                    {c.can_delete && (
                      <button type="button" onClick={() => void remove(c.id)} aria-label={t('Delete comment', 'Yorumu sil')}>
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
      <button className="g-pm-nav left" onClick={prev} aria-label={t('Previous', 'Önceki')}>
        <ChevronLeft size={22} />
      </button>
      <button className="g-pm-nav right" onClick={next} aria-label={t('Next', 'Sonraki')}>
        <ChevronRight size={22} />
      </button>
    </div>
  );
}
