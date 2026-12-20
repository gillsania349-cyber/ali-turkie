'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Clapperboard, Compass, GraduationCap, Radio, ShoppingBag, Tag, X, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { sapi } from '@/lib/social2/api';
import { compact } from '@/lib/social2/format';
import { useData, useLocalFlag, useT } from '@/lib/social2/hooks';
import type { Post, StoryGroup } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { PostCard } from '@/components/social2/PostCard';
import { PostModal } from '@/components/social2/PostModal';
import LiveRail from '@/components/social2/LiveRail';
import { Avatar, Empty, Skeleton, Verified } from '@/components/social2/ui';

const WELCOME_KEY = 'gp_social_welcome_closed';

function Shortcuts() {
  const { t } = useT();
  const items = [
    { href: '/social/shop', icon: <ShoppingBag size={16} />, en: 'Shopping', tr: 'Alışveriş' },
    { href: '/social/create?type=item', icon: <Camera size={16} />, en: 'Add to my items', tr: 'Eşyama ekle' },
    { href: '/social/explore', icon: <Compass size={16} />, en: 'Explore', tr: 'Keşfet' },
    { href: '/social/reels', icon: <Clapperboard size={16} />, en: 'Reels', tr: 'Reels' },
    { href: '/social/live', icon: <Radio size={16} />, en: 'Live', tr: 'Canlı' },
    { href: '/social/learn', icon: <GraduationCap size={16} />, en: 'Learn', tr: 'Öğren' },
  ];
  return (
    <div className="g-chips scroll">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className="g-chip pill">
          {i.icon}
          {t(i.en, i.tr)}
        </Link>
      ))}
    </div>
  );
}

function Welcome() {
  const { t } = useT();
  const { me } = useSocial();
  const [closed, setClosed] = useLocalFlag(WELCOME_KEY);
  if (closed) return <div className="g-home-shortcuts"><Shortcuts /></div>;
  return (
    <section className="g-welcome">
      <div className="g-between" style={{ alignItems: 'flex-start' }}>
        <p>
          <b>{me ? t(`Welcome, ${me.display_name.split(' ')[0]}`, `Hoş geldin ${me.display_name.split(' ')[0]}`) : t('Welcome to Gedikpascha Social', 'Gedikpascha Sosyal’e hoş geldin')}</b>{' '}
          <span className="g-muted">👋 {t('Where shall we start?', 'Nereden başlayalım?')}</span>
        </p>
        <button
          className="g-icon-btn"
          style={{ width: 32, height: 32, marginTop: -4 }}
          aria-label={t('Close', 'Kapat')}
          onClick={() => setClosed(true)}
        >
          <X size={18} />
        </button>
      </div>
      <Shortcuts />
    </section>
  );
}

function Composer() {
  const { t } = useT();
  const { me } = useSocial();
  if (!me) return null;
  return (
    <div className="g-composer">
      <Avatar person={me} size={40} />
      <Link href="/social/create?type=post" className="g-composer-input">
        {t(`What are you sharing today, ${me.display_name.split(' ')[0]}?`, `Bugün ne paylaşıyorsun, ${me.display_name.split(' ')[0]}?`)}
      </Link>
      <Link href="/social/create?type=post" className="g-btn g-btn-soft g-hide-mobile">
        <Camera size={17} /> {t('Photo', 'Fotoğraf')}
      </Link>
      <Link href="/social/create?type=listing" className="g-btn g-btn-soft">
        <Tag size={16} /> {t('Sell', 'Sat')}
      </Link>
    </div>
  );
}

function RightRail() {
  const { t, locale } = useT();
  const { me } = useSocial();
  const { data: people, mutate } = useData(`suggest:${me?.id ?? 'anon'}`, () => sapi.suggestions());
  const { data: lives } = useData('lives', () => sapi.lives());
  const { requireAuth } = useSocial();
  const live = (lives || []).filter((l) => l.status === 'live');
  return (
    <aside className="g-rail">
      {me && (
        <div className="g-rail-me">
          <Link href={`/social/profile/${me.username}`}>
            <Avatar person={me} size={52} />
          </Link>
          <div className="g-grow">
            <Link href={`/social/profile/${me.username}`} className="g-strong" style={{ display: 'block' }}>
              {me.username}
            </Link>
            <span className="g-muted g-small">{me.display_name}</span>
          </div>
          <Link href="/social/settings" className="g-text-btn g-small">
            {t('Settings', 'Ayarlar')}
          </Link>
        </div>
      )}
      {!!people?.length && (
        <section>
          <div className="g-between" style={{ marginBottom: 10 }}>
            <h3 className="g-rail-title">{t('Suggested for you', 'Senin için önerilenler')}</h3>
            <Link href="/social/explore?tab=people" className="g-small g-strong">
              {t('See all', 'Tümünü gör')}
            </Link>
          </div>
          {people.map((p) => (
            <div className="g-rail-person" key={p.id}>
              <Link href={`/social/profile/${p.username}`}>
                <Avatar person={p} size={36} />
              </Link>
              <div className="g-grow" style={{ minWidth: 0 }}>
                <Link href={`/social/profile/${p.username}`} className="g-row g-strong" style={{ gap: 4 }}>
                  <span className="g-ellipsis">{p.username}</span>
                  {p.is_verified && <Verified size={13} />}
                </Link>
                <div className="g-muted g-xs g-ellipsis">{p.follows_you ? t('Follows you', 'Seni takip ediyor') : p.city ? p.city : p.display_name}</div>
              </div>
              <button
                className="g-text-btn g-small"
                onClick={async () => {
                  if (!requireAuth()) return;
                  await sapi.follow(p.id);
                  mutate((prev) => (prev || []).filter((x) => x.id !== p.id));
                  toast.success(t(`You follow @${p.username}`, `@${p.username} takip ediliyor`));
                }}
              >
                {p.follows_you ? t('Follow back', 'Geri takip et') : t('Follow', 'Takip et')}
              </button>
            </div>
          ))}
        </section>
      )}
      {!!live.length && (
        <section style={{ marginTop: 28 }}>
          <div className="g-between" style={{ marginBottom: 12 }}>
            <h3 className="g-rail-title g-row">
              <span className="g-live-badge">{t('LIVE', 'CANLI')}</span> {t('On air now', 'Şu an yayında')}
            </h3>
            <Link href="/social/live" className="g-small g-strong">
              {t('All', 'Tümü')}
            </Link>
          </div>
          {live.map((l) => (
            <Link key={l.id} href={`/social/live?watch=${l.id}`} className="g-rail-live">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.cover_url ?? undefined} alt="" />
              <span className="g-grow">
                <b className="g-ellipsis" style={{ display: 'block' }}>{l.title}</b>
                <span className="g-muted g-small">
                  @{l.host?.username} · 👁 {compact(l.viewers, locale)}
                </span>
              </span>
            </Link>
          ))}
        </section>
      )}
      <footer className="g-rail-foot">
        <Link href="/social/help">{t('Help', 'Yardım')}</Link> · <Link href="/social/guarantee">{t('Safe shopping', 'Güvenli alışveriş')}</Link> ·{' '}
        <Link href="/social/create?type=listing">{t('Become a seller', 'Satıcı ol')}</Link> · <Link href="/legal/privacy">KVKK</Link> · <Link href="/legal/terms">{t('Terms', 'Koşullar')}</Link>
        <br />© {new Date().getFullYear()} Gedikpascha
      </footer>
    </aside>
  );
}

function Feed({ tab, onOpen }: { tab: string; onOpen: (p: Post, list: Post[]) => void }) {
  const { t } = useT();
  const { me } = useSocial();
  const [items, setItems] = useState<Post[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    setItems(null);
    sapi
      .feed(tab)
      .then((r) => {
        if (!alive) return;
        setItems(r.items);
        setNext(r.next);
      })
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, [tab, me?.id]);

  const more = useCallback(async () => {
    if (!next || loadingMore) return;
    setLoadingMore(true);
    try {
      const r = await sapi.feed(tab, next);
      setItems((prev) => [...(prev || []), ...r.items.filter((x) => !(prev || []).some((p) => p.id === x.id))]);
      setNext(r.next);
    } finally {
      setLoadingMore(false);
    }
  }, [next, loadingMore, tab]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && void more(), { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [more]);

  if (items === null)
    return (
      <div style={{ display: 'grid', gap: 30, marginTop: 20 }}>
        {[0, 1].map((i) => (
          <div key={i}>
            <div className="g-row" style={{ marginBottom: 12 }}>
              <Skeleton w={40} h={40} r={40} />
              <div style={{ flex: 1, display: 'grid', gap: 6 }}>
                <Skeleton w="30%" />
                <Skeleton w="20%" h={11} />
              </div>
            </div>
            <span className="g-skel" style={{ display: 'block', aspectRatio: '4 / 5', borderRadius: 14 }} />
          </div>
        ))}
      </div>
    );
  if (!items.length)
    return (
      <Empty
        icon={<Sparkles size={26} />}
        title={tab === 'following' ? t('Nothing from people you follow yet', 'Takip ettiklerinden henüz paylaşım yok') : t('No posts yet', 'Henüz gönderi yok')}
        body={tab === 'following' ? t('Follow sellers and friends to see their posts here.', 'Satıcıları ve arkadaşlarını takip et, paylaşımları burada görünsün.') : undefined}
        action={
          <Link href="/social/explore" className="g-btn g-btn-ink">
            {t('Explore', 'Keşfet')}
          </Link>
        }
      />
    );
  return (
    <>
      {items.map((p) => (
        <PostCard key={p.id} post={p} onOpen={(x) => onOpen(x, items)} onRemoved={() => setItems(items.filter((x) => x.id !== p.id))} />
      ))}
      <div ref={sentinel} style={{ height: 1 }} />
      {loadingMore && (
        <div style={{ padding: 20, display: 'grid', placeItems: 'center' }}>
          <span className="g-spinner" />
        </div>
      )}
      {!next && items.length > 3 && <p className="g-muted g-small" style={{ textAlign: 'center', padding: 24 }}>{t('You’re all caught up ✨', 'Hepsini gördün ✨')}</p>}
    </>
  );
}

function HomeInner() {
  const { data: lives } = useData('lives', () => sapi.lives());
  const { t } = useT();
  const { me } = useSocial();
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<'foryou' | 'following'>('foryou');
  const { data: stories, mutate } = useData<StoryGroup[]>(`stories:${me?.id ?? 'anon'}`, () => sapi.stories());
  // The open post lives in the URL (?post=…), so links and the back button work.
  const openId = params.get('post');
  const [list, setList] = useState<Post[]>([]);

  const open = (p: Post, items: Post[]) => {
    setList(items);
    router.push(`/social?post=${p.id}`, { scroll: false });
  };

  return (
    <div className="g-home">
      <div className="g-home-col">
        <LiveRail lives={lives} stories={stories} onStories={(update) => mutate((prev) => update(prev || []))} />
        <Welcome />
        <Composer />
        <div className="g-tabs g-home-tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'foryou'} onClick={() => setTab('foryou')}>
            {t('For you', 'Sana özel')}
          </button>
          <button role="tab" aria-selected={tab === 'following'} onClick={() => setTab('following')}>
            {t('Following', 'Takip ettiklerin')}
          </button>
        </div>
        <Feed tab={tab} onOpen={open} />
      </div>
      <RightRail />
      <PostModal
        postId={openId}
        list={list}
        onClose={() => router.push('/social', { scroll: false })}
        onNavigate={(id) => router.replace(`/social?post=${id}`, { scroll: false })}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeInner />
    </Suspense>
  );
}
