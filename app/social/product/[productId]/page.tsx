'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronRight,
  Eye,
  Heart,
  Lock,
  Mail,
  MapPin,
  MessageCircleQuestion,
  Package,
  Pencil,
  Send,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Truck,
  User,
  X,
  PackageX,
} from 'lucide-react';
import { toast } from 'sonner';
import { errorCode, errorMessage, sapi } from '@/lib/social2/api';
import { dateLabel, money, placeLabel, replyLabel, tCategory, tColor, tCondition, tGender, tType } from '@/lib/social2/format';
import { useData, useT } from '@/lib/social2/hooks';
import type { Listing, ListingDetail } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { Questions } from '@/components/social2/Questions';
import { SwapOfferModal, useWantsText } from '@/components/social2/SwapOfferModal';
import { Avatar, Empty, FavButton, Modal, ProductCard, Skeleton, Stars, Verified } from '@/components/social2/ui';

function Gallery({ listing }: { listing: ListingDetail }) {
  const { t } = useT();
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const imgs = listing.images.length ? listing.images : [''];
  return (
    <div className="g-pd-gallery">
      {imgs.length > 1 && (
        <div className="g-pd-thumbs" role="tablist" aria-label={t('Photos', 'Fotoğraflar')}>
          {imgs.map((src, k) => (
            <button key={k} role="tab" aria-selected={k === i} onClick={() => setI(k)} className={k === i ? 'on' : ''}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
      <div className="g-pd-main">
        <button className="g-pd-main-btn" onClick={() => setZoom(true)} aria-label={t('Enlarge photo', 'Fotoğrafı büyüt')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imgs[i]} alt={listing.title} />
        </button>
        {listing.status !== 'sold' && <FavButton listing={listing} />}
        {imgs.length > 1 && (
          <span className="g-carousel-count" style={{ top: 'auto', bottom: 14, right: '50%', transform: 'translateX(50%)' }}>
            {i + 1} / {imgs.length}
          </span>
        )}
        {listing.status === 'sold' && <span className="g-pcard-tag dark" style={{ top: 14, left: 14 }}>{t('Sold', 'Satıldı')}</span>}
      </div>
      {zoom && (
        <div className="g-story-overlay" onClick={() => setZoom(false)} role="dialog" aria-label={t('Photo', 'Fotoğraf')}>
          <button className="g-pm-close" aria-label={t('Close', 'Kapat')}>
            <X size={26} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imgs[i]} alt="" style={{ maxWidth: '94vw', maxHeight: '92vh', objectFit: 'contain', borderRadius: 8 }} />
        </div>
      )}
    </div>
  );
}

function OfferModal({ listing, open, onClose }: { listing: ListingDetail; open: boolean; onClose: () => void }) {
  const { t, locale } = useT();
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const quick = [0.9, 0.85, 0.8].map((x) => Math.round((listing.price * x) / 10) * 10);
  const send = async () => {
    setBusy(true);
    try {
      const r = await sapi.makeOffer(listing.id, Number(amount));
      toast.success(t('Offer sent. The seller will answer in your Shopping chat.', 'Teklif gönderildi. Satıcı Alışveriş sohbetinde yanıtlar.'));
      onClose();
      router.push(`/social/messages?t=${r.thread_id}`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('Make an offer', 'Teklif ver')}
      footer={
        <button className="g-btn g-btn-ink" disabled={!amount || Number(amount) < 20 || Number(amount) >= listing.price || busy} onClick={() => void send()}>
          {t('Send offer', 'Teklifi gönder')}
        </button>
      }
    >
      <p className="g-muted g-small" style={{ marginBottom: 12 }}>
        {t('Listed at', 'İlan fiyatı')} <b style={{ color: 'var(--text)' }}>{money(listing.price, locale)}</b>.{' '}
        {t('If the seller accepts, you can buy at your price.', 'Satıcı kabul ederse bu fiyattan satın alabilirsin.')}
      </p>
      <div className="g-input-wrap">
        <span className="g-input-affix">₺</span>
        <input className="g-input affixed" style={{ height: 52, fontSize: 20, fontWeight: 700 }} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} placeholder="0" autoFocus />
      </div>
      <div className="g-chips" style={{ marginTop: 12 }}>
        {quick.map((q) => (
          <button key={q} className="g-chip" onClick={() => setAmount(String(q))}>
            {money(q, locale)}
          </button>
        ))}
      </div>
    </Modal>
  );
}

function SellerCard({ listing }: { listing: ListingDetail }) {
  const { t, locale } = useT();
  const { requireAuth } = useSocial();
  const s = listing.seller_profile;
  const [state, setState] = useState(s?.follow_state ?? 'none');
  if (listing.seller_hidden || !s) {
    return (
      <div className="g-pd-seller">
        <span className="g-av" style={{ width: 52, height: 52 }}>
          <User size={24} />
        </span>
        <div className="g-grow">
          <b>{t('Seller', 'Satıcı')}</b>
          <div className="g-small g-muted g-row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {listing.seller_rating?.avg ? <Stars value={listing.seller_rating.avg} /> : <span>{t('New seller', 'Yeni satıcı')}</span>}
            {listing.seller_rating?.sales ? <span>· {t(`${listing.seller_rating.sales} sales`, `${listing.seller_rating.sales} satış`)}</span> : null}
            {replyLabel(listing.seller_reply_minutes, locale) && <span>· {replyLabel(listing.seller_reply_minutes, locale)}</span>}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="g-pd-seller">
      <Link href={`/social/profile/${s.username}`}>
        <Avatar person={s} size={52} />
      </Link>
      <div className="g-grow" style={{ minWidth: 0 }}>
        <div className="g-row" style={{ gap: 6 }}>
          <Link href={`/social/profile/${s.username}`} className="g-strong">
            {s.display_name}
          </Link>
          {s.is_verified && <Verified />}
        </div>
        <div className="g-small g-muted g-row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {s.rating_avg ? <Stars value={s.rating_avg} /> : <span>{t('New seller', 'Yeni satıcı')}</span>}
          {s.sales_count ? <span>· {t(`${s.sales_count} sales`, `${s.sales_count} satış`)}</span> : null}
          {replyLabel(s.reply_minutes, locale) && <span>· {replyLabel(s.reply_minutes, locale)}</span>}
        </div>
        {s.district && <div className="g-xs g-muted">{s.district}{s.city ? `, ${s.city}` : ''}</div>}
      </div>
      {!s.is_me && state !== 'approved' && (
        <button
          className="g-btn g-btn-blue g-btn-sm"
          onClick={async () => {
            if (!requireAuth()) return;
            const r = await sapi.follow(s.id);
            setState(r.state as typeof state);
          }}
        >
          {state === 'pending' ? t('Requested', 'İstek gönderildi') : t('Follow', 'Takip et')}
        </button>
      )}
    </div>
  );
}

function Strip({ title, items, more }: { title: string; items: Listing[]; more?: React.ReactNode }) {
  if (!items.length) return null;
  return (
    <section className="g-pd-strip">
      <div className="g-between" style={{ marginBottom: 12 }}>
        <h2 className="g-section-title">{title}</h2>
        {more}
      </div>
      <div className="g-strip">
        {items.map((l) => (
          <div key={l.id} className="g-strip-item">
            <ProductCard listing={l} />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function ProductPage() {
  const { productId } = useParams<{ productId: string }>();
  const { t, locale } = useT();
  const router = useRouter();
  const { me, requireAuth, refresh } = useSocial();
  const wantsText = useWantsText();
  const { data, error, loading, reload } = useData(`listing:${productId}:${me?.id ?? ''}`, () => sapi.listing(productId));
  const [offer, setOffer] = useState(false);
  const [swap, setSwap] = useState(false);
  const [more, setMore] = useState(false);
  const [deliveryOpen, setDeliveryOpen] = useState(false);

  useEffect(() => {
    document.body.classList.add('g-hide-bottom');
    return () => document.body.classList.remove('g-hide-bottom');
  }, []);

  if (loading && !data)
    return (
      <div className="g-page">
        <div className="g-pd">
          <span className="g-skel" style={{ display: 'block', aspectRatio: '4 / 5', borderRadius: 18 }} />
          <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
            <Skeleton w="30%" />
            <Skeleton w="80%" h={32} />
            <Skeleton w="40%" h={28} />
            <Skeleton w="100%" h={48} />
          </div>
        </div>
      </div>
    );
  if (error || !data)
    return <Empty icon={<PackageX size={26} />} title={t('Item not found', 'Ürün bulunamadı')} body={t('It may have been removed or sold.', 'Kaldırılmış ya da satılmış olabilir.')} action={<Link className="g-btn g-btn-ink" href="/social/shop">{t('Back to the Shop', 'Mağaza’ya dön')}</Link>} />;

  const l = data;
  const sold = l.status !== 'active';
  const swapOnly = l.item_state === 'swap';
  const facts = [tCondition(l.condition, locale), l.size && `${l.category === 'Ayakkabı' ? t('Size', 'Numara') : t('Size', 'Beden')} ${l.size}`, tColor(l.color, locale), t('Single piece', 'Tek parça')].filter(Boolean);
  const place = placeLabel(l.place, locale);

  const addToCart = async (buyNow: boolean) => {
    if (!requireAuth()) return;
    try {
      if (buyNow) {
        router.push(`/social/checkout?buy=${l.id}`);
        return;
      }
      await sapi.addToCart(l.id);
      void refresh();
      toast.success(t('Added to cart', 'Sepete eklendi'), { action: { label: t('Go to cart', 'Sepete git'), onClick: () => router.push('/social/cart') } });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const message = async () => {
    if (!requireAuth()) return;
    try {
      const r = await sapi.openDeal(l.id);
      router.push(`/social/messages?t=${r.id}`);
    } catch (e) {
      if (errorCode(e) === 'seller_no_messages') {
        toast.info(t('This seller doesn’t take messages — ask a public question instead.', 'Bu satıcı mesaj almıyor; soru sorabilirsin.'));
        document.getElementById('questions')?.scrollIntoView({ behavior: 'smooth' });
      } else toast.error(errorMessage(e));
    }
  };

  const buyButtons = (sticky?: boolean) =>
    l.is_mine ? (
      <div className={sticky ? 'g-pd-sticky' : 'g-pd-buy'}>
        <Link className="g-btn g-btn-ink g-btn-lg" href={`/social/account?s=items&edit=${l.id}`}>
          <Pencil size={17} /> {t('Edit in my items', 'Eşyam’da düzenle')}
        </Link>
      </div>
    ) : sold ? null : swapOnly ? (
      <div className={sticky ? 'g-pd-sticky' : 'g-pd-buy'}>
        <button className="g-btn g-btn-ink g-btn-lg" onClick={() => requireAuth() && setSwap(true)}>
          <ArrowLeftRight size={18} /> {t('Propose a swap', 'Takas öner')}
        </button>
        <button className="g-btn g-btn-line g-btn-lg" onClick={() => void addToCart(true)}>
          {t(`Buy for ${money(l.price, locale)}`, `${money(l.price, locale)}’e satın al`)}
        </button>
      </div>
    ) : (
      <div className={sticky ? 'g-pd-sticky' : 'g-pd-buy'}>
        {sticky && (
          <span className="g-pd-sticky-price">
            <b>{money(l.price, locale)}</b>
            {l.compare_at_price ? <s>{money(l.compare_at_price, locale)}</s> : null}
          </span>
        )}
        <button className="g-btn g-btn-ink g-btn-lg" onClick={() => void addToCart(true)} disabled={l.on_vacation}>
          {t('Buy now', 'Hemen al')}
        </button>
        <button className="g-btn g-btn-line g-btn-lg" onClick={() => void addToCart(false)} disabled={l.on_vacation}>
          <ShoppingCart size={18} /> {t('Add to cart', 'Sepete ekle')}
        </button>
      </div>
    );

  return (
    <div className="g-page">
      <nav className="g-crumbs" aria-label={t('Breadcrumb', 'Konum')}>
        <Link href="/social">{t('Social', 'Sosyal')}</Link>
        <ChevronRight size={13} />
        <Link href={swapOnly ? '/social/exchange' : '/social/shop'}>{swapOnly ? t('Swap', 'Takas') : t('Shop', 'Mağaza')}</Link>
        {l.category && (
          <>
            <ChevronRight size={13} />
            <Link href={`/social/shop?category=${encodeURIComponent(l.category)}`}>{tCategory(l.category, locale)}</Link>
          </>
        )}
        <ChevronRight size={13} />
        <span className="g-ellipsis">{l.title}</span>
      </nav>

      <div className="g-pd">
        <Gallery listing={l} />
        <div className="g-pd-info">
          <div className="g-between" style={{ alignItems: 'flex-start' }}>
            <div>
              {l.brand && (
                <Link href={`/social/shop?brand=${encodeURIComponent(l.brand)}`} className="g-pd-brand">
                  {l.brand}
                </Link>
              )}
              <h1 className="g-pd-title">{l.title}</h1>
            </div>
            <button
              className="g-icon-btn"
              aria-label={t('Share', 'Paylaş')}
              onClick={() => {
                void navigator.clipboard?.writeText(location.href);
                toast.success(t('Link copied', 'Bağlantı kopyalandı'));
              }}
            >
              <Send size={20} />
            </button>
          </div>
          <div className="g-pd-price">
            {money(l.price, locale)}
            {l.compare_at_price ? <s>{money(l.compare_at_price, locale)}</s> : null}
            {l.discount_pct ? <span className="off">-%{l.discount_pct}</span> : null}
          </div>
          <p className="g-pd-facts">
            {facts.join(' · ')}
            {(l.is_exchangeable || l.allow_offers) && !swapOnly && (
              <b>
                {' · '}
                {l.is_exchangeable && l.allow_offers ? t('Open to swaps and offers', 'Takasa ve teklife açık') : l.is_exchangeable ? t('Open to swap', 'Takasa açık') : t('Open to offers', 'Teklife açık')}
              </b>
            )}
          </p>
          {swapOnly && (
            <div className="g-note" style={{ marginBottom: 14 }}>
              <ArrowLeftRight size={16} />
              <span>
                <b>{t('Accepts in return:', 'Karşılığında kabul ettiği:')}</b> {wantsText(l.swap_wants)}
              </span>
            </div>
          )}

          {l.my_order && (
            <Link href={`/social/account?s=orders&o=${l.my_order.id}`} className="g-note petrol" style={{ marginBottom: 14 }}>
              <Package size={16} /> {t('You bought this · See your order', 'Bunu sen aldın · Siparişini gör')}
            </Link>
          )}

          {!l.is_mine && !sold && (
            <div className="g-pd-lines">
              <p>
                <Truck size={17} />
                <span>
                  {l.delivery.shipping_fee ? (
                    <>
                      {t('Shipping', 'Kargo')} {money(l.delivery.shipping_fee, locale)} · {money(l.delivery.free_shipping_from, locale)} {t('and above ships free', 've üzeri sepette ücretsiz')}
                    </>
                  ) : (
                    t('Free shipping', 'Ücretsiz kargo')
                  )}
                  <br />
                  <span className="g-muted">
                    {t('Estimated delivery', 'Tahmini teslim')}: {dateLabel(l.delivery.eta, locale)}
                  </span>
                </span>
              </p>
              {place && (
                <p>
                  <MapPin size={17} />
                  <span>
                    {place}
                    {l.delivery.hand_delivery_possible && (
                      <b className="g-petrol">
                        {' · '}
                        {t('Hand delivery possible · choose at checkout', 'Elden teslim edilebilir · ödemede seç')}
                      </b>
                    )}
                  </span>
                </p>
              )}
            </div>
          )}

          {buyButtons()}

          {!l.is_mine && !sold && (
            <div className="g-pd-links">
              {l.allow_offers && !swapOnly && (
                <button onClick={() => requireAuth() && setOffer(true)}>
                  <Tag size={16} /> {t('Make an offer', 'Teklif ver')}
                </button>
              )}
              {l.is_exchangeable && !swapOnly && (
                <button onClick={() => requireAuth() && setSwap(true)}>
                  <ArrowLeftRight size={16} /> {t('Propose a swap', 'Takas öner')}
                </button>
              )}
              {l.can_message ? (
                <button onClick={() => void message()}>
                  <Mail size={16} /> {t('Message seller', 'Satıcıya yaz')}
                </button>
              ) : (
                <button onClick={() => document.getElementById('questions')?.scrollIntoView({ behavior: 'smooth' })}>
                  <MessageCircleQuestion size={16} /> {t('Ask a question', 'Soru sor')}
                </button>
              )}
            </div>
          )}

          {l.on_vacation && !l.is_mine && (
            <p className="g-note warn" style={{ marginTop: 12 }}>
              {t('The seller is on holiday; you can’t buy this right now.', 'Satıcı tatilde; şu an satın alınamaz.')}
            </p>
          )}

          {l.is_mine && l.owner_stats && (
            <div className="g-pd-stats">
              <span>
                <Eye size={16} /> {l.owner_stats.views} {t('views', 'görüntülenme')}
              </span>
              <span>
                <Heart size={16} /> {l.owner_stats.favourites} {t('favourites', 'favori')}
              </span>
              <span>
                <Tag size={16} /> {l.owner_stats.offers} {t('offers', 'teklif')}
              </span>
              {!l.show_name && (
                <span>
                  <Lock size={16} /> {t('Your name isn’t shown on this listing', 'Bu ilanda adın görünmüyor')}
                </span>
              )}
            </div>
          )}

          {!l.is_mine && (
            <button className="g-pd-protect" onClick={() => setDeliveryOpen(!deliveryOpen)} aria-expanded={deliveryOpen}>
              <ShieldCheck size={18} />
              <span className="g-grow">
                <b>{t('Delivery and protection', 'Teslimat ve koruma')}</b> · {dateLabel(l.delivery.eta, locale)} · {t(`${l.delivery.return_days}-day returns`, `${l.delivery.return_days} gün iade`)}
              </span>
              <ChevronRight size={16} style={{ transform: deliveryOpen ? 'rotate(90deg)' : 'none' }} />
            </button>
          )}
          {deliveryOpen && (
            <div className="g-pd-protect-body">
              <p>{t('Your payment is held by Gedikpascha until you confirm the item arrived as described.', 'Ödemen, ürün anlatıldığı gibi gelene kadar Gedikpascha’da bekler.')}</p>
              <p>{t('If there’s a problem, open a return within 14 days.', 'Sorun olursa 14 gün içinde iade talebi açabilirsin.')}</p>
              <p>{t('Never pay outside the site — buyer protection only covers payments made here.', 'Site dışında ödeme yapma; alıcı koruması yalnızca buradan yapılan ödemeleri kapsar.')}</p>
              <Link className="g-link" href="/social/guarantee">{t('Gedikpascha Guarantee ›', 'Gedikpascha Güvencesi ›')}</Link>
            </div>
          )}

          <SellerCard listing={l} />
          {!l.is_mine && (
            <p className="g-small g-muted" style={{ marginTop: 8 }}>
              {t('Have the same one?', 'Sende de aynısı var mı?')}{' '}
              <Link className="g-link" href={`/social/create?type=listing&like=${l.id}`}>
                {t('I have it too, sell ›', 'Aynısı bende de var, sat ›')}
              </Link>
            </p>
          )}
        </div>
      </div>

      <div className="g-pd-lower">
        <section>
          <h2 className="g-section-title">{t('Description', 'Açıklama')}</h2>
          {l.description ? (
            <p className={`g-pd-desc ${more ? '' : 'clamp'}`}>{l.description}</p>
          ) : (
            <p className="g-muted g-small" style={{ marginTop: 8 }}>{t('No description.', 'Açıklama yok.')}</p>
          )}
          {(l.description?.length ?? 0) > 260 && !more && (
            <button className="g-text-btn" onClick={() => setMore(true)}>
              {t('More', 'Devamı')}
            </button>
          )}
          <dl className="g-specs">
            {l.category && (
              <>
                <dt>{t('Category', 'Kategori')}</dt>
                <dd>{tCategory(l.category, locale)}</dd>
              </>
            )}
            {l.type_name && (
              <>
                <dt>{t('Type', 'Tür')}</dt>
                <dd>{tType(l.type_name, locale)}</dd>
              </>
            )}
            {l.brand && (
              <>
                <dt>{t('Brand', 'Marka')}</dt>
                <dd>{l.brand}</dd>
              </>
            )}
            {l.size && (
              <>
                <dt>{t('Size', 'Beden')}</dt>
                <dd>{l.size}</dd>
              </>
            )}
            {l.color && (
              <>
                <dt>{t('Colour', 'Renk')}</dt>
                <dd>{tColor(l.color, locale)}</dd>
              </>
            )}
            {l.gender && (
              <>
                <dt>{t('For', 'Cinsiyet')}</dt>
                <dd>{tGender(l.gender, locale)}</dd>
              </>
            )}
            <dt>{t('Condition', 'Durum')}</dt>
            <dd>{tCondition(l.condition, locale)}</dd>
          </dl>
        </section>
        <Questions
          productId={l.id}
          initial={l.questions}
          isSeller={l.is_mine}
          allowOffers={l.allow_offers}
          sellerTakesMessages={l.seller_takes_messages}
          sellerHidden={l.seller_hidden}
          sold={sold}
        />
      </div>

      <Strip
        title={
          l.seller_hidden
            ? t(`${l.more_from_seller.length} more from this seller`, `Bu satıcının ${l.more_from_seller.length} ürünü daha`)
            : t(`More from @${l.seller?.username ?? ''}`, `@${l.seller?.username ?? ''} satıcısından daha fazla`)
        }
        items={l.more_from_seller}
        more={
          !l.seller_hidden && l.seller ? (
            <Link href={`/social/profile/${l.seller.username}?tab=items`} className="g-text-btn g-small">
              {t('See all', 'Tümünü gör')}
            </Link>
          ) : null
        }
      />
      <Strip title={t('Similar items', 'Benzer ürünler')} items={l.similar} />

      <div className="g-only-mobile" style={{ height: 80 }} />
      <div className="g-only-mobile">
        {buyButtons(true)}
      </div>

      {offer && <OfferModal listing={l} open={offer} onClose={() => setOffer(false)} />}
      <SwapOfferModal listingId={l.id} open={swap} onClose={() => setSwap(false)} onSent={() => void reload()} />
    </div>
  );
}
