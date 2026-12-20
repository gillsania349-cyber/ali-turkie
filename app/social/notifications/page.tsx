'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeftRight, Bell, CheckCheck, GraduationCap, Heart, MessageCircle, MessageCircleQuestion, Package, Radio, Tag, UserPlus, User } from 'lucide-react';
import { toast } from 'sonner';
import { sapi } from '@/lib/social2/api';
import { ago, money } from '@/lib/social2/format';
import { useData, useNow, useT } from '@/lib/social2/hooks';
import type { Notification } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { Avatar, Empty, LoginWall, Skeleton } from '@/components/social2/ui';

type Filter = 'all' | 'social' | 'shopping' | 'swap' | 'learn';

function describe(n: Notification, t: (en: string, tr: string) => string, locale: 'en' | 'tr') {
  const d = n.data || {};
  const title = d.title ? `“${d.title}”` : '';
  const map: Record<string, { text: string; href?: string; group: Filter; icon: React.ReactNode; cta?: string }> = {
    like: { text: t('liked your post', 'gönderini beğendi'), href: `/social?post=${n.entity_id}`, group: 'social', icon: <Heart size={16} /> },
    comment: { text: t(`commented: ${d.text ?? ''}`, `yorum yaptı: ${d.text ?? ''}`), href: `/social?post=${n.entity_id}`, group: 'social', icon: <MessageCircle size={16} /> },
    story_like: { text: t('liked your story', 'hikâyeni beğendi'), href: '/social', group: 'social', icon: <Heart size={16} /> },
    story_comment: { text: t(`commented on your story: ${d.text ?? ''}`, `hikâyene yorum yaptı: ${d.text ?? ''}`), href: '/social', group: 'social', icon: <MessageCircle size={16} /> },
    mention: { text: t('mentioned you in a post', 'bir gönderide senden bahsetti'), href: `/social?post=${n.entity_id}`, group: 'social', icon: <MessageCircle size={16} /> },
    follow: { text: t('started following you', 'seni takip etmeye başladı'), group: 'social', icon: <UserPlus size={16} />, cta: n.actor_followed ? undefined : t('Follow back', 'Geri takip et') },
    follow_request: { text: t('wants to follow you', 'seni takip etmek istiyor'), href: '/social/settings?s=privacy', group: 'social', icon: <UserPlus size={16} />, cta: t('Review', 'İncele') },
    follow_approved: { text: t('accepted your follow request', 'takip isteğini kabul etti'), group: 'social', icon: <UserPlus size={16} /> },
    live: { text: t(`is live: ${d.title ?? ''}`, `canlı yayına başladı: ${d.title ?? ''}`), href: n.entity_id ? `/social/live?watch=${n.entity_id}` : '/social/live', group: 'social', icon: <Radio size={16} />, cta: t('Watch', 'İzle') },
    new_listing: { text: t(`listed ${title}`, `yeni ilan ekledi: ${title}`), href: `/social/product/${n.entity_id}`, group: 'shopping', icon: <Tag size={16} /> },
    price_drop: { text: t(`dropped the price: ${title} ${money(d.old_price, locale)} → ${money(d.price, locale)}`, `fiyatı düşürdü: ${title} ${money(d.old_price, locale)} → ${money(d.price, locale)}`), href: `/social/product/${n.entity_id}`, group: 'shopping', icon: <Tag size={16} />, cta: t('View', 'Ürüne git') },
    wait_on_sale: { text: t(`${title} you were waiting for is on sale`, `beklediğin ${title} satışa çıktı`), href: `/social/product/${n.entity_id}`, group: 'shopping', icon: <Bell size={16} />, cta: t('View', 'Ürüne git') },
    wait_count: { text: t(`${d.count} people asked to be told when ${title} is on sale`, `${d.count} kişi ${title} parçan için “Satışa çıkınca haber ver” dedi`), href: '/social/account?s=items', group: 'shopping', icon: <Bell size={16} />, cta: t('Put on sale', 'Satışa çıkar') },
    question: { text: t(`New question on ${title}`, `${title} için yeni soru`), href: `/social/product/${n.entity_id}#questions`, group: 'shopping', icon: <MessageCircleQuestion size={16} />, cta: t('Answer', 'Cevapla') },
    question_answered: { text: t(`Your question on ${title} was answered`, `${title} sorun yanıtlandı`), href: `/social/product/${n.entity_id}#questions`, group: 'shopping', icon: <MessageCircleQuestion size={16} /> },
    price_offer: { text: t(`New offer ${money(d.amount, locale)} on ${title}`, `${title} için ${money(d.amount, locale)} teklif`), href: '/social/messages?box=deal', group: 'shopping', icon: <Tag size={16} />, cta: t('Answer', 'Yanıtla') },
    offer_accepted: { text: t(`Your offer of ${money(d.amount, locale)} was accepted`, `${money(d.amount, locale)} teklifin kabul edildi`), href: '/social/cart', group: 'shopping', icon: <Tag size={16} /> },
    offer_declined: { text: t('Your offer was declined', 'Teklifin reddedildi'), group: 'shopping', icon: <Tag size={16} /> },
    sold: { text: t(`Sold: ${title} — ship within 2 working days`, `Satıldı: ${title} — 2 iş günü içinde kargola`), href: `/social/account?s=sales&o=${n.entity_id}`, group: 'shopping', icon: <Package size={16} />, cta: t('Ship', 'Kargoya ver') },
    sold_hand: { text: t(`Sold by hand delivery: ${title} — set up the meet-up`, `Elden teslimle satıldı: ${title} — buluşmayı ayarla`), href: `/social/account?s=sales&o=${n.entity_id}`, group: 'shopping', icon: <Package size={16} />, cta: t('Arrange', 'Ayarla') },
    order_shipped: { text: t(`Your order ${title} has shipped${d.tracking ? ` · ${d.tracking}` : ''}`, `${title} siparişin kargoya verildi${d.tracking ? ` · ${d.tracking}` : ''}`), href: '/social/account?s=orders', group: 'shopping', icon: <Package size={16} /> },
    order_delivered: { text: t(`${title} was delivered. All good?`, `${title} teslim edildi. Sorun yok mu?`), href: `/social/account?s=orders&o=${n.entity_id}`, group: 'shopping', icon: <Package size={16} />, cta: t('Confirm', 'Onayla') },
    order_completed: { text: t(`The buyer confirmed ${title}; your earnings are withdrawable`, `Alıcı ${title} siparişini onayladı; kazancın çekilebilir`), href: '/social/account?s=earnings', group: 'shopping', icon: <Package size={16} /> },
    order_cancelled: { text: t(`Order cancelled: ${title}`, `Sipariş iptal edildi: ${title}`), href: `/social/account?s=orders&o=${n.entity_id}`, group: 'shopping', icon: <Package size={16} /> },
    meetup_proposed: { text: t(`Meet-up proposed for ${title} at ${d.place}`, `${title} için buluşma önerildi: ${d.place}`), href: `/social/account?o=${n.entity_id}`, group: 'shopping', icon: <Package size={16} />, cta: t('Pick time', 'Saat seç') },
    meetup_agreed: { text: t(`Meet-up agreed: ${d.place}`, `Buluşma kesinleşti: ${d.place}`), href: `/social/account?o=${n.entity_id}`, group: 'shopping', icon: <Package size={16} /> },
    meetup_reminder: { text: t(`Reminder: meet-up tomorrow for ${title} · ${d.place}`, `Hatırlatma: yarın ${title} için buluşma · ${d.place}`), href: `/social/account?o=${n.entity_id}`, group: 'shopping', icon: <Bell size={16} /> },
    handover_done: { text: t(`Handover complete: ${title}`, `Teslim tamamlandı: ${title}`), group: 'shopping', icon: <Package size={16} /> },
    swap_offer: { text: t(`New swap offer for ${title}`, `${title} için takas teklifi`), href: '/social/exchange?tab=offers', group: 'swap', icon: <ArrowLeftRight size={16} />, cta: t('See offer', 'Teklifi gör') },
    swap_counter: { text: t(`Counter-offer on ${title}`, `${title} için karşı teklif`), href: '/social/exchange?tab=offers', group: 'swap', icon: <ArrowLeftRight size={16} /> },
    swap_accepted: { text: t(`Swap accepted: ${title}`, `Takas kabul edildi: ${title}`), href: '/social/exchange?tab=offers', group: 'swap', icon: <ArrowLeftRight size={16} /> },
    swap_declined: { text: t(`Swap declined: ${title}`, `Takas reddedildi: ${title}`), group: 'swap', icon: <ArrowLeftRight size={16} /> },
    swap_auto_declined: { text: t(`${title} was swapped with someone else`, `${title} başkasıyla takaslandı`), group: 'swap', icon: <ArrowLeftRight size={16} /> },
    swap_shipped: { text: t(`The other side shipped (${title})`, `Karşı taraf kargoladı (${title})`), href: '/social/exchange?tab=offers', group: 'swap', icon: <ArrowLeftRight size={16} /> },
    swap_completed: { text: t('Swap completed 🎉', 'Takas tamamlandı 🎉'), group: 'swap', icon: <ArrowLeftRight size={16} /> },
    swap_cancelled: { text: t(`Swap cancelled: ${title}`, `Takas iptal edildi: ${title}`), group: 'swap', icon: <ArrowLeftRight size={16} /> },
    swap_dispute: { text: t('A problem was reported for one of your swaps', 'Takaslarından biri için sorun bildirildi'), href: '/social/exchange?tab=offers', group: 'swap', icon: <ArrowLeftRight size={16} />, cta: t('View', 'Gör') },
    swap_dispute_update: {
      text: d.status === 'resolved' ? t('Our team resolved the problem with your swap', 'Ekibimiz takasındaki sorunu çözdü') : t('Update on your swap problem', 'Takas sorununda güncelleme'),
      href: '/social/exchange?tab=offers',
      group: 'swap',
      icon: <ArrowLeftRight size={16} />,
    },
    lesson_request: { text: t(`New lesson request: ${d.topic}`, `Yeni ders talebi: ${d.topic}`), href: `/social/learn/requests?r=${n.entity_id}`, group: 'learn', icon: <GraduationCap size={16} />, cta: t('Reply', 'Yanıtla') },
    lesson_times: { text: t(`Times offered for ${d.topic}`, `${d.topic} için saat önerildi`), href: `/social/learn/requests?r=${n.entity_id}`, group: 'learn', icon: <GraduationCap size={16} />, cta: t('Pick time', 'Saat seç') },
    lesson_message: { text: t(`New message about ${d.topic}`, `${d.topic} hakkında yeni mesaj`), href: `/social/learn/requests?r=${n.entity_id}`, group: 'learn', icon: <GraduationCap size={16} /> },
    lesson_scheduled: { text: t(`Lesson planned: ${d.topic}`, `Ders planlandı: ${d.topic}`), href: `/social/learn/requests?r=${n.entity_id}`, group: 'learn', icon: <GraduationCap size={16} /> },
    lesson_declined: { text: t(`Your request for ${d.topic} was declined; your credit is back`, `${d.topic} talebin reddedildi; hakkın geri geldi`), href: `/social/learn/requests?r=${n.entity_id}`, group: 'learn', icon: <GraduationCap size={16} /> },
    lesson_cancelled: { text: t(`Lesson cancelled: ${d.topic}`, `Ders iptal edildi: ${d.topic}`), href: `/social/learn/requests?r=${n.entity_id}`, group: 'learn', icon: <GraduationCap size={16} /> },
    lesson_credit_refunded: { text: t('Your teacher credit was given back', 'Hoca hakkın geri verildi'), href: '/social/learn', group: 'learn', icon: <GraduationCap size={16} /> },
    lesson_no_show_reported: { text: t(`A no-show was reported for ${d.topic}. You have 72 hours to answer.`, `${d.topic} için “gelmedi” bildirildi. Cevap için 72 saatin var.`), href: `/social/learn/requests?r=${n.entity_id}`, group: 'learn', icon: <GraduationCap size={16} />, cta: t('Answer', 'Cevapla') },
    lesson_review: { text: t(`New ${d.rating}★ review`, `Yeni ${d.rating}★ değerlendirme`), group: 'learn', icon: <GraduationCap size={16} /> },
  };
  return map[n.type] ?? { text: n.type, group: 'social' as Filter, icon: <Bell size={16} /> };
}

/** "N people are waiting for this item": photo, a price hint from similar items, and one button to put it on sale. */
function WaitPrompt({ productId, count }: { productId: string; count: number }) {
  const { t, locale } = useT();
  const { data: item } = useData(`wait-item:${productId}`, () => sapi.listing(productId));
  const { data: hint } = useData(item?.category ? `hint:${item.category}:${item.type_name ?? ''}` : null, () => sapi.priceHint(item!.category!, item!.type_name || undefined));
  if (!item) return null;
  const price = item.price || hint?.mid;
  return (
    <div className="g-wait-prompt">
      {item.images[0] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.images[0]} alt="" />
      )}
      <div className="g-grow" style={{ minWidth: 0 }}>
        <p>
          {t('Put it on sale and we’ll tell ', 'Satışa çıkarırsan ')}
          <b>{t(`${count} people`, `${count} kişiye`)}</b>
          {t(' right away.', ' hemen haber veririz.')}
        </p>
        {hint && (
          <small className="g-muted">
            {t(`Similar items sold for ${money(hint.low, locale)}–${money(hint.high, locale)}.`, `Benzerleri ${money(hint.low, locale)}–${money(hint.high, locale)} arasında satıldı.`)}
          </small>
        )}
      </div>
      <Link className="g-btn g-btn-ink g-btn-sm" href={`/social/create?type=listing&edit=${productId}`}>
        {t('Put on sale', 'Satışa çıkar')}
        {price ? ` · ${money(price, locale)}` : ''}
      </Link>
    </div>
  );
}

export default function NotificationsPage() {
  const { t, locale } = useT();
  const { me, meLoading, refresh, requireAuth } = useSocial();
  const { data, mutate } = useData(me ? 'notifications' : null, () => sapi.notifications());
  const [filter, setFilter] = useState<Filter>('all');
  const now = useNow();
  useEffect(() => {
    if (!data?.some((n) => !n.read)) return;
    const h = setTimeout(() => {
      void sapi.readNotifications().then(() => refresh());
    }, 2500);
    return () => clearTimeout(h);
  }, [data, refresh]);
  if (!meLoading && !me) return <LoginWall title={t('Notifications', 'Bildirimler')} body={t('Log in to see your notifications.', 'Bildirimlerini görmek için giriş yap.')} />;
  const items = (data ?? []).map((n) => ({ n, d: describe(n, t, locale) })).filter((x) => filter === 'all' || x.d.group === filter);
  const age = (x: (typeof items)[number]) => now - new Date(x.n.created_at).getTime();
  const today = items.filter((x) => age(x) < 86400_000);
  const week = items.filter((x) => age(x) >= 86400_000 && age(x) < 7 * 86400_000);
  const older = items.filter((x) => age(x) >= 7 * 86400_000);
  const block = (title: string, list: typeof items) =>
    list.length ? (
      <section>
        <h3 className="g-kicker" style={{ margin: '18px 4px 6px' }}>{title}</h3>
        <div className="g-card">
          {list.map(({ n, d }) => (
            <div key={n.id} className={`g-notif ${n.read ? '' : 'unread'}`}>
              {n.actor ? (
                <Link href={`/social/profile/${n.actor.username}`}>
                  <Avatar person={n.actor} size={42} />
                </Link>
              ) : (
                <span className="g-av" style={{ width: 42, height: 42 }}>
                  {n.data?.anonymous ? <User size={18} /> : d.icon}
                </span>
              )}
              <div className="g-grow" style={{ minWidth: 0 }}>
                <Link href={d.href ?? '#'} style={{ display: 'block' }}>
                  <p>
                    {n.actor && !n.data?.anonymous && <b>{n.actor.username} </b>}
                    {d.text}
                  </p>
                  <span className="g-xs g-muted">{ago(n.created_at, locale)}</span>
                </Link>
                {n.type === 'wait_count' && n.entity_id && <WaitPrompt productId={n.entity_id} count={Number(n.data?.count) || 0} />}
              </div>
              {d.cta && n.type !== 'wait_count' &&
                (n.type === 'follow' && n.actor ? (
                  <button
                    className="g-btn g-btn-blue g-btn-sm"
                    onClick={async () => {
                      if (!requireAuth()) return;
                      await sapi.follow(n.actor!.id);
                      mutate((prev) => (prev ?? []).map((x) => (x.id === n.id ? { ...x, actor_followed: true } : x)));
                      toast.success(t('Following', 'Takip ediliyor'));
                    }}
                  >
                    {d.cta}
                  </button>
                ) : (
                  <Link className="g-btn g-btn-soft g-btn-sm" href={d.href ?? '#'}>
                    {d.cta}
                  </Link>
                ))}
            </div>
          ))}
        </div>
      </section>
    ) : null;
  return (
    <div className="g-page-narrow">
      <div className="g-ph">
        <h1>{t('Notifications', 'Bildirimler')}</h1>
        <button
          className="g-btn g-btn-soft g-btn-sm"
          onClick={async () => {
            await sapi.readNotifications();
            mutate((prev) => (prev ?? []).map((x) => ({ ...x, read: true })));
            void refresh();
          }}
        >
          <CheckCheck size={16} /> {t('Mark all read', 'Tümünü okundu say')}
        </button>
      </div>
      <div className="g-chips scroll">
        {(
          [
            ['all', t('All', 'Tümü')],
            ['social', t('Social', 'Sosyal')],
            ['shopping', t('Shopping', 'Alışveriş')],
            ['swap', t('Swap', 'Takas')],
            ['learn', t('Learn', 'Öğren')],
          ] as [Filter, string][]
        ).map(([k, label]) => (
          <button key={k} className={`g-chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>
            {label}
          </button>
        ))}
      </div>
      {!data ? (
        <div style={{ display: 'grid', gap: 10, marginTop: 20 }}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} h={60} r={14} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Empty icon={<Bell size={26} />} title={t('No notifications yet', 'Henüz bildirim yok')} />
      ) : (
        <>
          {block(t('Today', 'Bugün'), today)}
          {block(t('This week', 'Bu hafta'), week)}
          {block(t('Earlier', 'Daha önce'), older)}
        </>
      )}
    </div>
  );
}
