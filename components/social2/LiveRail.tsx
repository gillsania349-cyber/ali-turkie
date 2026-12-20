'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useT } from '@/lib/social2/hooks';
import type { LiveSummary, StoryGroup } from '@/lib/social2/types';
import { useSocial } from './SocialContext';
import { StoryViewer, patchStory } from './Stories';
import { Avatar } from './ui';

/** "20:30" today, "Yarın 14:00" tomorrow, otherwise "12 Oca 14:00". */
function when(iso: string | null, locale: string, t: (en: string, tr: string) => string) {
  if (!iso) return t('Soon', 'Yakında');
  const d = new Date(iso);
  const loc = locale === 'tr' ? 'tr-TR' : 'en-GB';
  const time = d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(new Date())) / 86400000);
  if (diff <= 0) return time;
  if (diff === 1) return `${t('Tomorrow', 'Yarın')} ${time}`;
  return `${d.toLocaleDateString(loc, { day: 'numeric', month: 'short' })} ${time}`;
}

/**
 * The row at the top of the feed, Instagram-style: a Share button, your story, hosts who are
 * live now (CANLI), upcoming lives with their start time, then everyone's stories.
 * A story ring is coloured while it has something new and turns grey once seen.
 */
export default function LiveRail({
  lives,
  stories,
  onStories,
}: {
  lives: LiveSummary[] | null | undefined;
  stories?: StoryGroup[] | null;
  onStories?: (update: (groups: StoryGroup[]) => StoryGroup[]) => void;
}) {
  const { t, locale } = useT();
  const { me } = useSocial();
  const [open, setOpen] = useState<number | null>(null);
  const trackRef = useRef<HTMLElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });

  const live = (lives || []).filter((l) => l.status === 'live' && l.host);
  const soon = (lives || [])
    .filter((l) => l.status === 'scheduled' && l.host)
    .sort((a, b) => String(a.scheduled_at).localeCompare(String(b.scheduled_at)));
  const liveHosts = new Set(live.map((l) => l.host?.id));
  // Someone who is live shows once, as live; their stories wait until the live ends.
  const groups = (stories || []).filter((g) => g.is_me || !liveHosts.has(g.user.id));
  const mine = groups.find((g) => g.is_me);
  const others = groups.filter((g) => !g.is_me);
  // The viewer plays your story first, then the others in rail order.
  const ordered = mine ? [mine, ...others] : others;

  const measure = () => {
    const el = trackRef.current;
    if (!el) return;
    setEdge({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  };
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [lives, stories]); // eslint-disable-line react-hooks/exhaustive-deps

  const storyItem = (g: StoryGroup, index: number) => (
    <button key={g.user.id} type="button" className="g-lr-it" onClick={() => setOpen(index)} title={g.user.username}>
      <span className={`g-lr-ring ${g.all_seen ? 'is-seen' : 'is-story'}`}>
        <span className="g-lr-face">
          <Avatar person={g.user} size={60} />
        </span>
      </span>
      <span className="g-lr-nm">{g.is_me ? t('Your story', 'Hikâyen') : g.user.username}</span>
    </button>
  );

  return (
    <div className="g-lrail-wrap">
      <nav className="g-lrail" aria-label={t('Stories and live streams', 'Hikâyeler ve canlı yayınlar')} ref={trackRef} onScroll={measure}>
        <Link href={me ? '/social/create?type=story' : `/auth/login?redirect=${encodeURIComponent('/social/create?type=story')}`} className="g-lr-it">
          <span className="g-lr-ring is-add">
            <span className="g-lr-face">
              <Plus size={24} />
            </span>
          </span>
          <span className="g-lr-nm">{t('Share', 'Paylaş')}</span>
        </Link>

        {mine ? storyItem(mine, 0) : null}

        {live.map((l) => (
          <Link key={l.id} href={`/social/live?watch=${l.id}`} className="g-lr-it" title={l.title}>
            <span className="g-lr-ring is-live">
              <span className="g-lr-face">
                <Avatar person={l.host} size={60} />
              </span>
              <span className="g-lr-tag is-live">{t('LIVE', 'CANLI')}</span>
            </span>
            <span className="g-lr-nm">{l.host?.username}</span>
          </Link>
        ))}

        {soon.map((l) => (
          <Link key={l.id} href={`/social/live?watch=${l.id}`} className="g-lr-it" title={l.title}>
            <span className="g-lr-ring is-soon">
              <span className="g-lr-face">
                <Avatar person={l.host} size={60} />
              </span>
              <span className="g-lr-tag is-soon">
                <Bell size={10} />
                {when(l.scheduled_at, locale, t)}
              </span>
            </span>
            <span className="g-lr-nm">{l.host?.username}</span>
          </Link>
        ))}

        {others.map((g, i) => storyItem(g, mine ? i + 1 : i))}
      </nav>

      {edge.left && (
        <button type="button" className="g-lr-arrow left" onClick={() => trackRef.current?.scrollBy({ left: -340, behavior: 'smooth' })} aria-label={t('Scroll left', 'Sola kaydır')}>
          <ChevronLeft size={16} />
        </button>
      )}
      {edge.right && (
        <button type="button" className="g-lr-arrow right" onClick={() => trackRef.current?.scrollBy({ left: 340, behavior: 'smooth' })} aria-label={t('Scroll right', 'Sağa kaydır')}>
          <ChevronRight size={16} />
        </button>
      )}

      {open !== null && ordered.length > 0 && (
        <StoryViewer
          groups={ordered}
          start={Math.min(open, ordered.length - 1)}
          onClose={() => setOpen(null)}
          onPatch={(id, patch) => onStories?.((prev) => patchStory(prev, id, patch))}
        />
      )}
    </div>
  );
}
