'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Hash, MapPin, Search, SearchX, X } from 'lucide-react';
import { toast } from 'sonner';
import { sapi } from '@/lib/social2/api';
import { compact } from '@/lib/social2/format';
import { useData, useT } from '@/lib/social2/hooks';
import type { Post } from '@/lib/social2/types';
import { DiscoverTabs } from '@/components/social2/DiscoverTabs';
import { PostGrid } from '@/components/social2/PostGrid';
import { PostModal } from '@/components/social2/PostModal';
import { useSocial } from '@/components/social2/SocialContext';
import { Avatar, Empty, ProductCard, Verified } from '@/components/social2/ui';

type Tab = 'top' | 'posts' | 'people' | 'tags' | 'places' | 'products';

function GridSkeleton() {
  return (
    <div className="g-pgrid">
      {Array.from({ length: 9 }).map((_, i) => (
        <span key={i} className="g-skel" style={{ aspectRatio: '3 / 4', borderRadius: 0 }} />
      ))}
    </div>
  );
}

function FilterChips({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useT();
  return (
    <div className="g-chips" style={{ margin: '14px 0' }}>
      {[
        ['all', t('All', 'Tümü')],
        ['personal', t('Shares', 'Paylaşımlar')],
        ['shopping', t('Shopping', 'Alışveriş')],
      ].map(([k, label]) => (
        <button key={k} className={`g-chip g-btn-sm ${value === k ? 'on' : ''}`} style={{ height: 30 }} onClick={() => onChange(k)}>
          {label}
        </button>
      ))}
    </div>
  );
}

function PeopleList({ people }: { people: Awaited<ReturnType<typeof sapi.search>>['people'] }) {
  const { t } = useT();
  const { requireAuth } = useSocial();
  const [state, setState] = useState<Record<string, boolean>>({});
  if (!people.length) return <p className="g-muted" style={{ padding: 20 }}>{t('No people found.', 'Kişi bulunamadı.')}</p>;
  return (
    <div className="g-people">
      {people.map((p) => {
        const following = state[p.id] ?? p.is_following;
        return (
          <div key={p.id} className="g-person-row">
            <Link href={`/social/profile/${p.username}`}>
              <Avatar person={p} size={52} />
            </Link>
            <Link href={`/social/profile/${p.username}`} className="g-grow" style={{ minWidth: 0 }}>
              <b className="g-row" style={{ gap: 4 }}>
                {p.username} {p.is_verified && <Verified size={14} />}
              </b>
              <span className="g-muted g-small g-ellipsis" style={{ display: 'block' }}>
                {p.display_name}
                {p.bio ? ` · ${p.bio}` : ''}
              </span>
            </Link>
            <button
              className={`g-btn g-btn-sm ${following ? 'g-btn-soft' : 'g-btn-blue'}`}
              onClick={async () => {
                if (!requireAuth()) return;
                if (following) await sapi.unfollow(p.id);
                else await sapi.follow(p.id);
                setState((s) => ({ ...s, [p.id]: !following }));
              }}
            >
              {following ? t('Following', 'Takip ediliyor') : t('Follow', 'Takip et')}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function TagView({ tag }: { tag: string }) {
  const { t, locale } = useT();
  const [sort, setSort] = useState<'top' | 'recent'>('top');
  const [following, setFollowing] = useState(false);
  const { data } = useData(`tag:${tag}:${sort}`, () => sapi.tag(tag, sort));
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <div className="g-tag-head">
        <span className="g-tag-ico">
          <Hash size={34} />
        </span>
        <div>
          <h1 className="g-ph" style={{ margin: 0 }}>
            <span style={{ fontSize: 28, fontWeight: 800 }}>#{tag}</span>
          </h1>
          <p className="g-muted">{data ? t(`${compact(data.count, locale)} posts`, `${compact(data.count, locale)} gönderi`) : '…'}</p>
          <button
            className={`g-btn g-btn-sm ${following ? 'g-btn-soft' : 'g-btn-blue'}`}
            style={{ marginTop: 8 }}
            onClick={() => {
              setFollowing(!following);
              toast.success(following ? t('Unfollowed tag', 'Etiket takibi bırakıldı') : t('You follow this tag', 'Etiketi takip ediyorsun'));
            }}
          >
            {following ? t('Following', 'Takip ediliyor') : t('Follow tag', 'Etiketi takip et')}
          </button>
        </div>
      </div>
      <div className="g-tabs" style={{ marginBottom: 14 }}>
        <button role="tab" aria-selected={sort === 'top'} onClick={() => setSort('top')}>
          {t('Top', 'En iyiler')}
        </button>
        <button role="tab" aria-selected={sort === 'recent'} onClick={() => setSort('recent')}>
          {t('Recent', 'En yeniler')}
        </button>
      </div>
      {!data ? <GridSkeleton /> : data.items.length ? <PostGrid posts={data.items} onOpen={(p) => setOpen(p.id)} /> : <Empty icon={<Hash size={26} />} title={t('No posts with this tag', 'Bu etiketle gönderi yok')} />}
      <PostModal postId={open} list={data?.items} onClose={() => setOpen(null)} onNavigate={setOpen} />
    </>
  );
}

function PlaceView({ place }: { place: string }) {
  const { t, locale } = useT();
  const { data } = useData(`place:${place}`, () => sapi.place(place));
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <div className="g-tag-head">
        <span className="g-tag-ico">
          <MapPin size={34} />
        </span>
        <div>
          <span style={{ fontSize: 28, fontWeight: 800, display: 'block' }}>{place}</span>
          <p className="g-muted">{data ? t(`${compact(data.count, locale)} posts`, `${compact(data.count, locale)} gönderi`) : '…'}</p>
        </div>
      </div>
      {!data ? <GridSkeleton /> : data.items.length ? <PostGrid posts={data.items} onOpen={(p) => setOpen(p.id)} /> : <Empty icon={<MapPin size={26} />} title={t('No posts from here yet', 'Burada henüz gönderi yok')} />}
      <PostModal postId={open} list={data?.items} onClose={() => setOpen(null)} onNavigate={setOpen} />
    </>
  );
}

function SearchResults({ q }: { q: string }) {
  const { t } = useT();
  const [tab, setTab] = useState<Tab>('top');
  const [filter, setFilter] = useState('all');
  const { data } = useData(`search:${q}`, () => sapi.search(q));
  const [open, setOpen] = useState<string | null>(null);
  const posts = (data?.posts ?? []).filter((p) => filter === 'all' || (filter === 'shopping' ? p.is_shopping : !p.is_shopping));
  const tabs: [Tab, string, number | undefined][] = [
    ['top', t('Top', 'Öne çıkanlar'), undefined],
    ['posts', t('Posts', 'Gönderiler'), data?.posts.length],
    ['people', t('People', 'Kişiler'), data?.people.length],
    ['products', t('Items', 'Ürünler'), data?.products_total],
    ['tags', t('Tags', 'Etiketler'), data?.tags.length],
    ['places', t('Places', 'Yerler'), data?.places.length],
  ];
  return (
    <>
      <div className="g-tabs" style={{ marginBottom: 6 }}>
        {tabs.map(([k, label, n]) => (
          <button role="tab" key={k} aria-selected={tab === k} onClick={() => setTab(k)}>
            {label}
            {n != null && <small className="g-muted">{n}</small>}
          </button>
        ))}
      </div>
      {!data ? (
        <GridSkeleton />
      ) : tab === 'people' ? (
        <PeopleList people={data.people} />
      ) : tab === 'products' ? (
        data.products.length ? (
          <>
            <div className="g-grid-cards" style={{ marginTop: 16 }}>
              {data.products.map((l) => (
                <ProductCard key={l.id} listing={l} />
              ))}
            </div>
            <Link className="g-btn g-btn-soft" style={{ marginTop: 18 }} href={`/social/shop?q=${encodeURIComponent(q)}`}>
              {t(`See all ${data.products_total} in the Shop`, `Mağaza’da ${data.products_total} ürünün tümünü gör`)}
            </Link>
          </>
        ) : (
          <Empty icon={<SearchX size={26} />} title={t('No items found', 'Ürün bulunamadı')} />
        )
      ) : tab === 'tags' ? (
        <div className="g-people">
          {data.tags.map((x) => (
            <Link key={x.tag} href={`/social/explore?tag=${encodeURIComponent(x.tag.slice(1))}`} className="g-person-row">
              <span className="g-tag-ico sm">
                <Hash size={20} />
              </span>
              <b className="g-grow">{x.tag}</b>
              <span className="g-muted g-small">{t(`${x.count} posts`, `${x.count} gönderi`)}</span>
            </Link>
          ))}
          {!data.tags.length && <p className="g-muted" style={{ padding: 20 }}>{t('No tags found.', 'Etiket bulunamadı.')}</p>}
        </div>
      ) : tab === 'places' ? (
        <div className="g-people">
          {data.places.map((x) => (
            <Link key={x.place} href={`/social/explore?place=${encodeURIComponent(x.place)}`} className="g-person-row">
              <span className="g-tag-ico sm">
                <MapPin size={20} />
              </span>
              <b className="g-grow">{x.place}</b>
              <span className="g-muted g-small">{t(`${x.count} posts`, `${x.count} gönderi`)}</span>
            </Link>
          ))}
          {!data.places.length && <p className="g-muted" style={{ padding: 20 }}>{t('No places found.', 'Yer bulunamadı.')}</p>}
        </div>
      ) : (
        <>
          {tab === 'top' && (data.people.length > 0 || data.products.length > 0) && (
            <div className="g-top-results">
              {data.people.length > 0 && (
                <section>
                  <h3 className="g-kicker" style={{ margin: '14px 0 8px' }}>{t('People', 'Kişiler')}</h3>
                  <PeopleList people={data.people.slice(0, 3)} />
                </section>
              )}
              {data.products.length > 0 && (
                <section>
                  <div className="g-between" style={{ margin: '18px 0 10px' }}>
                    <h3 className="g-kicker">{t('Items', 'Ürünler')}</h3>
                    <button className="g-text-btn g-small" onClick={() => setTab('products')}>
                      {t('See all', 'Tümünü gör')}
                    </button>
                  </div>
                  <div className="g-strip">
                    {data.products.slice(0, 6).map((l) => (
                      <div key={l.id} className="g-strip-item">
                        <ProductCard listing={l} showSeller={false} />
                      </div>
                    ))}
                  </div>
                </section>
              )}
              <h3 className="g-kicker" style={{ margin: '22px 0 0' }}>{t('Posts', 'Gönderiler')}</h3>
            </div>
          )}
          <FilterChips value={filter} onChange={setFilter} />
          {posts.length ? <PostGrid posts={posts} onOpen={(p) => setOpen(p.id)} /> : <Empty icon={<SearchX size={26} />} title={t('No posts found', 'Gönderi bulunamadı')} />}
        </>
      )}
      <PostModal postId={open} list={posts} onClose={() => setOpen(null)} onNavigate={setOpen} />
    </>
  );
}

function ExploreGrid() {
  const [filter, setFilter] = useState('all');
  const { me } = useSocial();
  return <ExploreGridFor key={`${filter}:${me?.id ?? ''}`} filter={filter} setFilter={setFilter} />;
}

function ExploreGridFor({ filter, setFilter }: { filter: string; setFilter: (f: string) => void }) {
  const { t } = useT();
  const [items, setItems] = useState<Post[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [done, setDone] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true;
    sapi.explore(filter, 0).then((r) => {
      if (!alive) return;
      setItems(r.items);
      setOffset(r.items.length);
      setDone(r.items.length < 30);
    });
    return () => {
      alive = false;
    };
  }, [filter]);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || done || !items) return;
    const io = new IntersectionObserver(async (e) => {
      if (!e[0].isIntersecting) return;
      const r = await sapi.explore(filter, offset);
      setItems((prev) => [...(prev ?? []), ...r.items]);
      setOffset((o) => o + r.items.length);
      if (r.items.length < 30) setDone(true);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [items, offset, done, filter]);
  return (
    <>
      <FilterChips value={filter} onChange={setFilter} />
      {!items ? <GridSkeleton /> : items.length ? <PostGrid posts={items} onOpen={(p) => setOpen(p.id)} /> : <Empty icon={<Search size={26} />} title={t('Nothing here yet', 'Henüz burada bir şey yok')} />}
      <div ref={sentinel} style={{ height: 1 }} />
      <PostModal postId={open} list={items ?? []} onClose={() => setOpen(null)} onNavigate={setOpen} />
    </>
  );
}

function ExploreInner() {
  const { t } = useT();
  const params = useSearchParams();
  const q = params.get('q') || '';
  const tag = params.get('tag');
  const place = params.get('place');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (params.get('focus') === 'search') inputRef.current?.focus();
  }, [params]);
  const tabView = params.get('tab');
  return (
    <div className="g-page">
      <DiscoverTabs />
      {tag ? (
        <TagView tag={tag} />
      ) : place ? (
        <PlaceView place={place} />
      ) : (
        <>
          <div className="g-ph" style={{ margin: '18px 0 14px' }}>
            <div>
              <h1>{q ? t(`Results for “${q}”`, `“${q}” için sonuçlar`) : t('Explore', 'Keşfet')}</h1>
              {!q && <p>{t('Posts, people, tags and places.', 'Gönderiler, kişiler, etiketler ve yerler.')}</p>}
            </div>
          </div>
          <ExploreSearch key={q} q={q} inputRef={inputRef} />
          {q ? (
            <SearchResults q={q} />
          ) : (
            <>
              <BrowseTabs value={tabView} />
              {tabView === 'people' ? <SuggestedPeople /> : tabView === 'tags' ? <PopularTags /> : tabView === 'places' ? <PopularPlaces /> : <ExploreGrid />}
            </>
          )}
        </>
      )}
    </div>
  );
}

function ExploreSearch({ q, inputRef }: { q: string; inputRef: React.RefObject<HTMLInputElement | null> }) {
  const { t } = useT();
  const router = useRouter();
  const [input, setInput] = useState(q);
  return (
    <form
      className="g-input-wrap g-explore-search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(input.trim() ? `/social/explore?q=${encodeURIComponent(input.trim())}` : '/social/explore');
      }}
    >
      <Search size={18} />
      <input ref={inputRef} className="g-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('Search posts, people, #tags, places', 'Gönderi, kişi, #etiket, yer ara')} />
      {input && (
        <button type="button" className="g-explore-clear" onClick={() => router.push('/social/explore')} aria-label={t('Clear', 'Temizle')}>
          <X size={16} />
        </button>
      )}
    </form>
  );
}

/** Posts · People · Tags · Places, as in the template's Explore header. */
function BrowseTabs({ value }: { value: string | null }) {
  const { t } = useT();
  const router = useRouter();
  const tabs: [string | null, string][] = [
    [null, t('Posts', 'Gönderiler')],
    ['people', t('People', 'Kişiler')],
    ['tags', t('Tags', 'Etiketler')],
    ['places', t('Places', 'Yerler')],
  ];
  const current = ['people', 'tags', 'places'].includes(value ?? '') ? value : null;
  return (
    <div className="g-tabs" style={{ margin: '4px 0 12px' }}>
      {tabs.map(([k, label]) => (
        <button key={label} role="tab" aria-selected={current === k} onClick={() => router.replace(k ? `/social/explore?tab=${k}` : '/social/explore', { scroll: false })}>
          {label}
        </button>
      ))}
    </div>
  );
}

function PopularTags() {
  const { t } = useT();
  const { data } = useData('explore-tags', () => sapi.trending(30));
  if (!data) return <GridSkeleton />;
  if (!data.length) return <Empty icon={<Hash size={26} />} title={t('No tags yet', 'Henüz etiket yok')} />;
  return (
    <div className="g-people">
      {data.map((x) => (
        <Link key={x.tag} href={`/social/explore?tag=${encodeURIComponent(x.tag.replace(/^#/, ''))}`} className="g-person-row">
          <span className="g-tag-ico sm">
            <Hash size={20} />
          </span>
          <b className="g-grow">{x.tag.startsWith('#') ? x.tag : `#${x.tag}`}</b>
          <span className="g-muted g-small">{t(`${x.count} posts`, `${x.count} gönderi`)}</span>
        </Link>
      ))}
    </div>
  );
}

function PopularPlaces() {
  const { t } = useT();
  const { data } = useData('explore-places', () => sapi.popularPlaces());
  if (!data) return <GridSkeleton />;
  if (!data.length) return <Empty icon={<MapPin size={26} />} title={t('No places yet', 'Henüz yer yok')} />;
  return (
    <div className="g-people">
      {data.map((x) => (
        <Link key={x.place} href={`/social/explore?place=${encodeURIComponent(x.place)}`} className="g-person-row">
          <span className="g-tag-ico sm">
            <MapPin size={20} />
          </span>
          <b className="g-grow">{x.place}</b>
          <span className="g-muted g-small">{t(`${x.count} posts`, `${x.count} gönderi`)}</span>
        </Link>
      ))}
    </div>
  );
}

function SuggestedPeople() {
  const { t } = useT();
  const { data } = useData('suggest-all', () => sapi.suggestions());
  return (
    <>
      <h2 className="g-section-title" style={{ margin: '16px 0 8px' }}>{t('Suggested for you', 'Senin için önerilenler')}</h2>
      {data ? <PeopleList people={data.map((p) => ({ ...p, is_following: false, bio: null }))} /> : <GridSkeleton />}
    </>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={null}>
      <ExploreInner />
    </Suspense>
  );
}
