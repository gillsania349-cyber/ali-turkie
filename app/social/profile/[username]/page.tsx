'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import {
  Bookmark,
  Camera,
  Clapperboard,
  Grid3x3,
  Link2,
  Lock,
  MapPin,
  MoreHorizontal,
  Package,
  Search,
  ShieldAlert,
  UserRound,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { compact, replyLabel } from '@/lib/social2/format';
import { useData, useLocalFlag, useT } from '@/lib/social2/hooks';
import type { Post, ProfilePage } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { PostGrid } from '@/components/social2/PostGrid';
import { PostModal } from '@/components/social2/PostModal';
import { RichText } from '@/components/social2/PostCard';
import { Highlights } from '@/components/social2/Highlights';
import { Avatar, CardsSkeleton, Empty, Menu, Modal, ProductCard, Skeleton, Stars, Verified } from '@/components/social2/ui';

type Tab = 'posts' | 'reels' | 'items' | 'saved';

function FollowList({ username, kind, onClose }: { username: string; kind: 'followers' | 'following' | null; onClose: () => void }) {
  const { t } = useT();
  const { requireAuth } = useSocial();
  const [q, setQ] = useState('');
  const { data, mutate } = useData(kind ? `follows:${username}:${kind}` : null, () => sapi.followList(username, kind!));
  const list = (data ?? []).filter((p) => !q || `${p.username} ${p.display_name}`.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR')));
  return (
    <Modal open={Boolean(kind)} onClose={onClose} title={kind === 'followers' ? t('Followers', 'Takipçiler') : t('Following', 'Takip edilenler')}>
      <div className="g-input-wrap" style={{ marginBottom: 12 }}>
        <Search size={17} />
        <input className="g-input" placeholder={t('Search', 'Ara')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!data ? (
        <div style={{ display: 'grid', gap: 10 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} h={40} />
          ))}
        </div>
      ) : list.length === 0 ? (
        <p className="g-muted g-small">{t('Nobody here yet.', 'Henüz kimse yok.')}</p>
      ) : (
        list.map((p) => (
          <div key={p.id} className="g-rail-person">
            <Link href={`/social/profile/${p.username}`} onClick={onClose}>
              <Avatar person={p} size={42} />
            </Link>
            <Link href={`/social/profile/${p.username}`} onClick={onClose} className="g-grow" style={{ minWidth: 0 }}>
              <b className="g-row" style={{ gap: 4 }}>
                {p.username} {p.is_verified && <Verified size={13} />}
              </b>
              <span className="g-muted g-small">{p.display_name}</span>
            </Link>
            {!p.is_me && (
              <button
                className={`g-btn g-btn-sm ${p.is_following ? 'g-btn-soft' : 'g-btn-blue'}`}
                onClick={async () => {
                  if (!requireAuth()) return;
                  if (p.is_following) await sapi.unfollow(p.id);
                  else await sapi.follow(p.id);
                  mutate((prev) => (prev ?? []).map((x) => (x.id === p.id ? { ...x, is_following: !x.is_following } : x)));
                }}
              >
                {p.is_following ? t('Following', 'Takip ediliyor') : t('Follow', 'Takip et')}
              </button>
            )}
          </div>
        ))
      )}
    </Modal>
  );
}

function Header({ p, onChange, onList }: { p: ProfilePage; onChange: (p: ProfilePage) => void; onList: (k: 'followers' | 'following') => void }) {
  const { t, locale } = useT();
  const router = useRouter();
  const { requireAuth, me } = useSocial();
  const [busy, setBusy] = useState(false);
  const seller = !p.is_personal && (p.sales_count > 0 || p.rating_count > 0);

  const follow = async () => {
    if (!requireAuth()) return;
    setBusy(true);
    try {
      if (p.follow_state === 'approved' || p.follow_state === 'pending') {
        await sapi.unfollow(p.id);
        onChange({ ...p, follow_state: 'none', followers_count: p.followers_count - (p.follow_state === 'approved' ? 1 : 0) });
      } else {
        const r = await sapi.follow(p.id);
        onChange({ ...p, follow_state: r.state as ProfilePage['follow_state'], followers_count: p.followers_count + (r.state === 'approved' ? 1 : 0) });
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const message = async () => {
    if (!requireAuth()) return;
    try {
      const r = await sapi.openChat(p.username);
      router.push(`/social/messages?t=${r.id}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const stats = (
    <div className="g-prof-stats">
      <span>
        <b>{compact(p.posts_count, locale)}</b> {t('posts', 'gönderi')}
      </span>
      <button onClick={() => p.can_see_content && onList('followers')} disabled={!p.can_see_content}>
        <b>{compact(p.followers_count, locale)}</b> {t('followers', 'takipçi')}
      </button>
      <button onClick={() => p.can_see_content && onList('following')} disabled={!p.can_see_content}>
        <b>{compact(p.following_count, locale)}</b> {t('following', 'takip')}
      </button>
    </div>
  );

  return (
    <header className="g-prof-head">
      <div className="g-prof-avatar">
        <Avatar person={p} size={150} />
      </div>
      <div className="g-prof-main">
        <div className="g-prof-top">
          <h1 className="g-row" style={{ gap: 6 }}>
            {p.username} {p.is_verified && <Verified size={20} />}
          </h1>
          <div className="g-row-wrap">
            {p.is_me ? (
              <>
                <Link href="/social/settings?s=profile" className="g-btn g-btn-soft g-btn-sm">
                  {t('Edit profile', 'Profili düzenle')}
                </Link>
                <Link href="/social/account" className="g-btn g-btn-soft g-btn-sm">
                  <UserRound size={15} /> {t('My account', 'Hesabım')}
                </Link>
              </>
            ) : (
              <>
                <button className={`g-btn g-btn-sm ${p.follow_state === 'none' ? 'g-btn-blue' : 'g-btn-soft'}`} onClick={() => void follow()} disabled={busy}>
                  {p.follow_state === 'approved'
                    ? t('Following', 'Takip ediliyor')
                    : p.follow_state === 'pending'
                      ? t('Requested', 'İstek gönderildi')
                      : p.follows_you
                        ? t('Follow back', 'Geri takip et')
                        : t('Follow', 'Takip et')}
                </button>
                {me && (
                  <button className="g-btn g-btn-soft g-btn-sm" onClick={() => void message()}>
                    {t('Message', 'Mesaj gönder')}
                  </button>
                )}
              </>
            )}
            <Menu
              trigger={(tp) => (
                <button className="g-btn g-btn-soft g-btn-sm g-btn-icon" aria-label={t('More', 'Daha fazla')} {...tp}>
                  <MoreHorizontal size={18} />
                </button>
              )}
            >
              <button
                onClick={() => {
                  void navigator.clipboard?.writeText(location.href);
                  toast.success(t('Link copied', 'Bağlantı kopyalandı'));
                }}
              >
                <Link2 size={17} /> {t('Copy profile link', 'Profil bağlantısını kopyala')}
              </button>
              {!p.is_me && (
                <button onClick={() => toast.success(t('Thanks — our team will review it.', 'Teşekkürler; ekibimiz inceleyecek.'))}>
                  <ShieldAlert size={17} /> {t('Report', 'Şikâyet et')}
                </button>
              )}
              {p.is_me && (
                <Link href="/social/account?s=items">
                  <Package size={17} /> {t('My items', 'Eşyam')}
                </Link>
              )}
            </Menu>
          </div>
        </div>
        <div className="g-hide-mobile">{stats}</div>
        <div className="g-prof-bio">
          <b>{p.display_name}</b>
          {p.label && <span className="g-muted g-small">{p.label}</span>}
          {p.bio && (
            <p>
              <RichText text={p.bio} />
            </p>
          )}
          {p.district && (
            <p className="g-muted g-small g-row" style={{ gap: 4 }}>
              <MapPin size={13} /> {p.district}
              {p.city ? `, ${p.city}` : ''}
            </p>
          )}
          {seller && (
            <p className="g-prof-trust">
              {p.rating_avg ? (
                <>
                  <Stars value={p.rating_avg} count={p.rating_count} />
                </>
              ) : null}
              {p.sales_count ? <span>· {t(`${p.sales_count} sales`, `${p.sales_count} satış`)}</span> : null}
              {replyLabel(p.reply_minutes, locale) && <span>· {replyLabel(p.reply_minutes, locale)}</span>}
              {p.on_vacation && <span className="g-status wait">{t('On holiday', 'Tatilde')}</span>}
            </p>
          )}
          {p.mutual_followers.length > 0 && (
            <p className="g-muted g-small" style={{ marginTop: 4 }}>
              {t('Followed by', 'Takip edenler:')} <b style={{ color: 'var(--text)' }}>{p.mutual_followers.map((m) => m.username).join(', ')}</b>
            </p>
          )}
        </div>
      </div>
      <div className="g-only-mobile" style={{ gridColumn: '1 / -1' }}>
        {stats}
      </div>
    </header>
  );
}

function ProfileInner() {
  const { username } = useParams<{ username: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { t } = useT();
  const { me } = useSocial();
  const { data: p, error, mutate } = useData(`profile:${username}:${me?.id ?? ''}`, () => sapi.profile(username));
  const [tab, setTab] = useState<Tab>((params.get('tab') as Tab) || 'posts');
  const [list, setList] = useState<'followers' | 'following' | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [completeClosed, setCompleteClosed] = useLocalFlag('gp_profile_complete_closed');

  const canSee = p?.can_see_content;
  const postsKey = p && canSee && (tab === 'posts' || tab === 'reels') ? `pposts:${username}:${tab}:${me?.id ?? ''}` : null;
  const { data: posts } = useData(postsKey, () => sapi.profilePosts(username, tab === 'reels' ? 'reels' : 'posts'));
  const { data: items } = useData(p && canSee && tab === 'items' ? `pitems:${username}:${me?.id ?? ''}` : null, () => sapi.profileItems(username));
  const { data: saved } = useData(p?.is_me && tab === 'saved' ? 'saved-posts' : null, () => sapi.savedPosts());
  const gridPosts: Post[] = useMemo(() => (tab === 'saved' ? saved?.items : posts?.items) ?? [], [tab, saved, posts]);

  if (error)
    return <Empty icon={<UserRound size={26} />} title={t('Profile not found', 'Profil bulunamadı')} action={<Link href="/social" className="g-btn g-btn-ink">{t('Home', 'Ana Sayfa')}</Link>} />;
  if (!p)
    return (
      <div className="g-page-narrow" style={{ maxWidth: 940 }}>
        <div className="g-row" style={{ gap: 40 }}>
          <Skeleton w={150} h={150} r={150} />
          <div style={{ flex: 1, display: 'grid', gap: 12 }}>
            <Skeleton w="40%" h={24} />
            <Skeleton w="60%" />
            <Skeleton w="80%" />
          </div>
        </div>
      </div>
    );

  const tabs: { k: Tab; icon: React.ReactNode; en: string; tr: string; count?: number; lock?: boolean }[] = [
    { k: 'posts', icon: <Grid3x3 size={15} />, en: 'Posts', tr: 'Gönderiler' },
    { k: 'reels', icon: <Clapperboard size={15} />, en: 'Reels', tr: 'Reels' },
    { k: 'items', icon: <Package size={15} />, en: 'Items', tr: 'Eşyaları' },
    ...(p.is_me ? [{ k: 'saved' as Tab, icon: <Bookmark size={15} />, en: 'Saved', tr: 'Kaydedilenler', lock: true }] : []),
  ];
  const completion = p.is_me ? [Boolean(p.avatar_url), Boolean(p.bio), Boolean(p.district), p.posts_count > 0, Boolean(me?.phone_verified)] : [];
  const pct = completion.length ? Math.round((completion.filter(Boolean).length / completion.length) * 100) : 100;
  const nextStep = !p.avatar_url
    ? [t('Add a profile photo', 'Profil fotoğrafı ekle'), '/social/settings?s=profile']
    : !p.bio
      ? [t('Write a short bio', 'Kısa bir biyografi yaz'), '/social/settings?s=profile']
      : !p.district
        ? [t('Set your neighbourhood', 'Semtini seç'), '/social/settings?s=account']
        : p.posts_count === 0
          ? [t('Share your first post', 'İlk gönderini paylaş'), '/social/create?type=post']
          : [t('Verify your phone', 'Telefonunu doğrula'), '/social/settings?s=account'];

  return (
    <div className="g-page-narrow g-prof" style={{ maxWidth: 940 }}>
      <Header p={p} onChange={(np) => mutate(np)} onList={setList} />

      {p.is_me && pct < 100 && !completeClosed && (
        <div className="g-prof-complete">
          <span className="g-prof-ring" style={{ ['--p' as string]: `${pct}` }}>%{pct}</span>
          <span className="g-grow">
            <b>{t(`Your profile is ${pct}% complete`, `Profilin %${pct} tamam`)}</b> · {t('next:', 'sıradaki:')}{' '}
            <Link href={nextStep[1]} className="g-link">
              {nextStep[0]}
            </Link>
          </span>
          <button
            className="g-icon-btn"
            aria-label={t('Close', 'Kapat')}
            onClick={() => setCompleteClosed(true)}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {canSee && <Highlights username={username} />}

      {!canSee ? (
        <div className="g-card g-card-pad" style={{ textAlign: 'center', marginTop: 24, padding: 40 }}>
          <div className="g-empty-ico" style={{ margin: '0 auto 12px' }}>
            <Lock size={26} />
          </div>
          <h3 className="g-section-title">{t('This account is private', 'Bu hesap gizli')}</h3>
          <p className="g-muted" style={{ marginTop: 6 }}>{t('Follow to see their posts and items.', 'Gönderilerini ve eşyalarını görmek için takip et.')}</p>
        </div>
      ) : (
        <>
          <div className="g-prof-tabs" role="tablist">
            {tabs.map((x) => (
              <button
                key={x.k}
                role="tab"
                aria-selected={tab === x.k}
                onClick={() => {
                  setTab(x.k);
                  router.replace(`/social/profile/${username}${x.k === 'posts' ? '' : `?tab=${x.k}`}`, { scroll: false });
                }}
              >
                {x.icon}
                <span>{t(x.en, x.tr)}</span>
                {x.k === 'items' && items ? <small>{items.items.length}</small> : null}
                {x.lock && <Lock size={12} />}
              </button>
            ))}
          </div>

          {tab === 'items' ? (
            !items ? (
              <CardsSkeleton n={6} />
            ) : items.items.length === 0 ? (
              <Empty
                icon={<Package size={26} />}
                title={p.is_me ? t('Nothing on sale or in swap', 'Satışta ya da takasta parça yok') : t('No items yet', 'Henüz eşya yok')}
                body={p.is_me ? t('Visitors see items you sell or swap here. Your other items stay private in My items.', 'Ziyaretçiler burada sattığın ya da takasa koyduğun parçaları görür. Diğer eşyaların Eşyam’da sadece sana görünür.') : undefined}
                action={p.is_me ? <Link className="g-btn g-btn-ink" href="/social/account?s=items">{t('Open My items', 'Eşyam’ı aç')}</Link> : undefined}
              />
            ) : (
              <>
                {p.is_me && (
                  <p className="g-note" style={{ marginBottom: 16 }}>
                    <Lock size={15} />
                    <span>
                      {t('Visitors see only what you sell or swap with your name shown. Everything else stays private in ', 'Ziyaretçiler yalnızca adınla satışta veya takasta olan parçaları görür. Diğerleri sadece sana görünür: ')}
                      <Link className="g-link" href="/social/account?s=items">
                        {t('My items', 'Eşyam')}
                      </Link>
                    </span>
                  </p>
                )}
                <div className="g-grid-cards">
                  {items.items.map((l) => (
                    <ProductCard key={l.id} listing={l} showSeller={false} />
                  ))}
                </div>
              </>
            )
          ) : (tab === 'saved' ? !saved : !posts) ? (
            <div className="g-pgrid">
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="g-skel" style={{ aspectRatio: '3 / 4', borderRadius: 0 }} />
              ))}
            </div>
          ) : gridPosts.length === 0 ? (
            <Empty
              icon={tab === 'saved' ? <Bookmark size={26} /> : <Camera size={26} />}
              title={tab === 'saved' ? t('Nothing saved yet', 'Henüz kaydedilen yok') : tab === 'reels' ? t('No reels yet', 'Henüz reel yok') : t('No posts yet', 'Henüz gönderi yok')}
              body={
                tab === 'saved'
                  ? t('Save posts and reels to find them here. Favourite items are in My account.', 'Kaydettiğin gönderi ve reels burada. Favori ürünlerin Hesabım’da.')
                  : p.is_me
                    ? t('An outfit, a moment, a new find: share your first post.', 'Bir kombin, bir an ya da yeni aldığın bir parça: ilk gönderini paylaş.')
                    : undefined
              }
              action={
                p.is_me && tab !== 'saved' ? (
                  <Link className="g-btn g-btn-ink" href={`/social/create?type=${tab === 'reels' ? 'reel' : 'post'}`}>
                    {tab === 'reels' ? t('Share a reel', 'Reel paylaş') : t('Share a post', 'Gönderi paylaş')}
                  </Link>
                ) : tab === 'saved' ? (
                  <Link className="g-btn g-btn-soft" href="/social/account?s=favourites">
                    {t('My favourites', 'Favorilerim')}
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <PostGrid posts={gridPosts} onOpen={(x) => setOpen(x.id)} />
          )}
        </>
      )}

      <FollowList username={username} kind={list} onClose={() => setList(null)} />
      <PostModal postId={open} list={gridPosts} onClose={() => setOpen(null)} onNavigate={setOpen} />
    </div>
  );
}

export default function ProfileRoute() {
  return (
    <Suspense fallback={null}>
      <ProfileInner />
    </Suspense>
  );
}
