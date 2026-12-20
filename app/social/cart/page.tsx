'use client';

import Link from 'next/link';
import { Heart, ShieldCheck, ShoppingCart, Trash2, User } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { money, tCondition } from '@/lib/social2/format';
import { useData, useT } from '@/lib/social2/hooks';
import { useSocial } from '@/components/social2/SocialContext';
import { Avatar, Empty, LoginWall, ProductCard, Skeleton, Stars, Verified } from '@/components/social2/ui';

/** Empty cart: a short nudge plus a row of suggested items, as in the template. */
function EmptyCart() {
  const { t } = useT();
  const { data } = useData('cart-suggestions', () => sapi.shop({ sort: 'recommended', limit: 8 }));
  const items = data?.items ?? [];
  return (
    <div className="g-page">
      <div className="g-ph">
        <h1>{t('My cart', 'Sepetim')}</h1>
      </div>
      <Empty
        icon={<ShoppingCart size={26} />}
        title={t('Your cart is empty', 'Sepetin boş')}
        body={t('Add tagged items from the feed or from the Shop.', 'Akıştaki etiketli ürünlerden ya da mağazadan sepetine ekle.')}
        action={
          <Link className="g-btn g-btn-ink" href="/social/shop">
            {t('Start shopping', 'Alışverişe başla')}
          </Link>
        }
      />
      {items.length > 0 && (
        <section style={{ marginTop: 28 }}>
          <h2 className="g-section-title" style={{ marginBottom: 12 }}>{t('Picked for you', 'Sana önerilenler')}</h2>
          <div className="g-grid-cards">
            {items.slice(0, 8).map((l) => (
              <ProductCard key={l.id} listing={l} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function CartPage() {
  const { t, locale } = useT();
  const { me, meLoading, refresh } = useSocial();
  const { data, mutate } = useData(me ? 'cart' : null, () => sapi.cart());

  if (!meLoading && !me) return <LoginWall title={t('Your cart', 'Sepetin')} body={t('Log in to see your cart.', 'Sepetini görmek için giriş yap.')} />;
  if (!data)
    return (
      <div className="g-page">
        <Skeleton h={300} r={18} />
      </div>
    );
  if (!data.count) return <EmptyCart />;

  const remove = async (id: string, fav = false) => {
    try {
      if (fav) await sapi.favourite(id);
      mutate(await sapi.removeFromCart(id));
      void refresh();
      toast.success(fav ? t('Moved to favourites', 'Favorilere taşındı') : t('Removed', 'Kaldırıldı'));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const subtotal = data.groups.reduce((s, g) => s + g.subtotal, 0);
  const discount = data.groups.reduce((s, g) => s + g.discount, 0);
  const shipping = data.groups.reduce((s, g) => s + g.shipping, 0);
  const available = data.groups.flatMap((g) => g.items.filter((i) => i.available));

  return (
    <div className="g-page">
      <div className="g-ph">
        <h1>
          {t('Cart', 'Sepet')} <small>{t(`${data.count} items`, `${data.count} ürün`)}</small>
        </h1>
      </div>
      <div className="g-cart">
        <div className="g-stack" style={{ gap: 16 }}>
          {data.groups.map((g) => {
            const left = data.free_shipping_from - (g.subtotal - g.discount);
            return (
              <section key={g.key} className="g-card">
                <header className="g-cart-seller">
                  {g.seller_hidden || !g.seller ? (
                    <>
                      <span className="g-av" style={{ width: 32, height: 32 }}>
                        <User size={16} />
                      </span>
                      <b>{t('Seller', 'Satıcı')}</b>
                    </>
                  ) : (
                    <>
                      <Avatar person={g.seller} size={32} />
                      <Link href={`/social/profile/${g.seller.username}`} className="g-strong">
                        @{g.seller.username}
                      </Link>
                      {g.seller.is_verified && <Verified size={14} />}
                    </>
                  )}
                  {g.seller_rating?.avg ? <Stars value={g.seller_rating.avg} /> : null}
                </header>
                {g.items.map((i) => (
                  <div key={i.id} className={`g-cart-row ${i.available ? '' : 'na'}`}>
                    <Link href={`/social/product/${i.id}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={i.images[0]} alt="" />
                    </Link>
                    <div className="g-grow" style={{ minWidth: 0 }}>
                      <Link href={`/social/product/${i.id}`} className="g-strong g-ellipsis" style={{ display: 'block' }}>
                        {i.title}
                      </Link>
                      <span className="g-small g-muted">{[i.size, tCondition(i.condition, locale)].filter(Boolean).join(' · ')}</span>
                      {!i.available && <span className="g-status bad" style={{ display: 'inline-flex', marginTop: 4 }}>{i.status === 'sold' ? t('Sold', 'Satıldı') : t('Not available', 'Satın alınamaz')}</span>}
                      <div className="g-row" style={{ marginTop: 6, gap: 14 }}>
                        <button className="g-text-btn muted g-small" onClick={() => void remove(i.id)}>
                          <Trash2 size={14} /> {t('Remove', 'Kaldır')}
                        </button>
                        {!i.favourited && (
                          <button className="g-text-btn muted g-small" onClick={() => void remove(i.id, true)}>
                            <Heart size={14} /> {t('Move to favourites', 'Favorilere taşı')}
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <b>{money(i.unit_price, locale)}</b>
                      {i.offer_price && <span className="g-xs g-petrol" style={{ display: 'block' }}>{t('Your accepted offer', 'Kabul edilen teklifin')}</span>}
                    </div>
                  </div>
                ))}
                <footer className="g-cart-foot">
                  {g.bundle_pct > 0 ? (
                    <span className="g-petrol g-strong g-small">
                      {t(`Bundle discount ${g.bundle_pct}%`, `Paket indirimi %${g.bundle_pct}`)} · -{money(g.discount, locale)}
                    </span>
                  ) : (
                    g.items.filter((i) => i.available).length === 1 && <span className="g-small g-muted">{t('Add one more from this seller: 10% off both', 'Bu satıcıdan bir ürün daha ekle: ikisine %10 indirim')}</span>
                  )}
                  {g.shipping > 0 && left > 0 ? (
                    <div className="g-ship-bar">
                      <span className="g-small">{t(`${money(left, locale)} more for free shipping`, `Ücretsiz kargoya ${money(left, locale)} kaldı`)}</span>
                      <i>
                        <b style={{ width: `${Math.min(100, ((g.subtotal - g.discount) / data.free_shipping_from) * 100)}%` }} />
                      </i>
                    </div>
                  ) : (
                    g.items.some((i) => i.available) && <span className="g-small g-petrol">{t('Free shipping', 'Ücretsiz kargo')}</span>
                  )}
                </footer>
              </section>
            );
          })}
        </div>
        <aside className="g-card g-card-pad g-cart-sum">
          <h2 className="g-section-title">{t('Summary', 'Özet')}</h2>
          <dl>
            <dt>{t('Items', 'Ürünler')}</dt>
            <dd>{money(subtotal, locale)}</dd>
            {discount > 0 && (
              <>
                <dt>{t('Bundle discount', 'Paket indirimi')}</dt>
                <dd className="g-petrol">-{money(discount, locale)}</dd>
              </>
            )}
            <dt>{t('Shipping', 'Kargo')}</dt>
            <dd>{shipping ? money(shipping, locale) : t('Free', 'Ücretsiz')}</dd>
          </dl>
          <div className="g-between g-cart-total">
            <b>{t('Total', 'Toplam')}</b>
            <b>{money(data.total, locale)}</b>
          </div>
          <Link className={`g-btn g-btn-ink g-btn-lg g-btn-block ${available.length ? '' : 'disabled'}`} href={available.length ? '/social/checkout' : '#'} aria-disabled={!available.length}>
            {t('Go to checkout', 'Ödemeye geç')}
          </Link>
          <p className="g-help g-row" style={{ marginTop: 10, gap: 6 }}>
            <ShieldCheck size={15} /> {t('Paid on Gedikpascha, held until you confirm', 'Gedikpascha üzerinden ödenir, sen onaylayana kadar bekler')}
          </p>
        </aside>
      </div>
      <div className="g-cart-mobile g-only-mobile">
        <span>
          <span className="g-xs g-muted" style={{ display: 'block' }}>{t('Total', 'Toplam')}</span>
          <b>{money(data.total, locale)}</b>
        </span>
        <Link className="g-btn g-btn-ink" href="/social/checkout">
          {t('Go to checkout', 'Ödemeye geç')}
        </Link>
      </div>
    </div>
  );
}
