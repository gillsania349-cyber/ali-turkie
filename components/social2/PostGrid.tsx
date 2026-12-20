'use client';

import { Clapperboard, Copy, Heart, MessageCircle, Pin, Tag } from 'lucide-react';
import { compact } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { Post } from '@/lib/social2/types';
import { TEXT_BG } from './PostCard';

/** 3-column grid of posts (profile, explore, tags, places). */
export function PostGrid({ posts, onOpen, ratio = '3 / 4' }: { posts: Post[]; onOpen: (p: Post) => void; ratio?: string }) {
  const { t, locale } = useT();
  return (
    <div className="g-pgrid">
      {posts.map((p) => (
        <button key={p.id} className="g-pgrid-tile" style={{ aspectRatio: ratio }} onClick={() => onOpen(p)} aria-label={p.caption?.slice(0, 80) || t('Post', 'Gönderi')}>
          {p.kind === 'text' ? (
            <span className="g-pgrid-text" style={{ background: TEXT_BG[p.text_bg || 'ink'] }}>
              <span>{p.caption}</span>
            </span>
          ) : p.media[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.media[0].url} alt="" loading="lazy" />
          ) : null}
          <span className="g-pgrid-icons">
            {p.is_pinned && <Pin size={16} />}
            {p.kind === 'reel' && <Clapperboard size={16} />}
            {p.media.length > 1 && <Copy size={16} />}
            {p.is_shopping && <Tag size={16} />}
          </span>
          <span className="g-pgrid-hover">
            {!p.hide_likes && (
              <span>
                <Heart size={18} fill="#fff" /> {compact(p.likes_count, locale)}
              </span>
            )}
            <span>
              <MessageCircle size={18} fill="#fff" /> {compact(p.comments_count, locale)}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
