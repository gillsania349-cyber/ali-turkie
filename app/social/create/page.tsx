'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, ChevronDown, CircleAlert, Eye, Lock, MapPin, Repeat, Type } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { money, tCategory, tCondition, tGender, tType } from '@/lib/social2/format';
import { useData, useT } from '@/lib/social2/hooks';
import type { Listing, SwapWants } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { PhotoPicker } from '@/components/social2/PhotoPicker';
import { TEXT_BG } from '@/components/social2/PostCard';
import { WantsEditor } from '@/components/social2/WantsEditor';
import { LocationPicker } from '@/components/social2/LocationPicker';
import { LoginWall, ProductCard, Switch } from '@/components/social2/ui';

type Kind = 'listing' | 'post' | 'reel' | 'story' | 'item';

const TYPE_GUESS: [RegExp, string][] = [
  [/trençkot|trench/i, 'Trençkot'], [/ceket|jacket|bomber/i, 'Ceket'], [/mont|kaban|coat/i, 'Mont & Kaban'], [/jean|kot/i, 'Jean'], [/pantolon/i, 'Pantolon'],
  [/elbise|dress/i, 'Elbise'], [/kazak|hırka/i, 'Kazak & Hırka'], [/hoodie|sweat/i, 'Sweatshirt & hoodie'], [/gömlek|bluz|shirt/i, 'Gömlek & bluz'],
  [/tişört|t-shirt|tshirt/i, 'Tişört & atlet'], [/etek|skirt/i, 'Etek'], [/sneaker|spor ayakkab/i, 'Sneaker'], [/koşu/i, 'Koşu ayakkabısı'], [/bot\b|boot/i, 'Bot'],
  [/topuk|stiletto|heel/i, 'Topuklu'], [/loafer|makosen/i, 'Loafer & makosen'], [/sandalet/i, 'Sandalet'], [/sırt çanta|backpack/i, 'Sırt çantası'],
  [/omuz çanta|çanta|bag/i, 'Omuz çantası'], [/gözlük|glasses/i, 'Gözlük'], [/saat|watch/i, 'Saat'], [/kulaklık|headphone/i, 'Kulaklık'], [/telefon|iphone/i, 'Telefon'],
];

function SellForm({ editId, likeId }: { editId: string | null; likeId?: string | null }) {
  const { t, locale } = useT();
  const router = useRouter();
  const { me, refresh } = useSocial();
  const { data: tax } = useData('taxonomy', () => sapi.taxonomy());
  const [photos, setPhotos] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState('');
  const [size, setSize] = useState('');
  const [condition, setCondition] = useState('');
  const [price, setPrice] = useState('');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [gender, setGender] = useState('');
  const [description, setDescription] = useState('');
  const [swap, setSwap] = useState(false);
  const [wants, setWants] = useState<SwapWants>({ any: true });
  const [offers, setOffers] = useState(true);
  const [showName, setShowName] = useState(true);
  const [hand, setHand] = useState(false);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Listing | null>(null);
  const [loc, setLoc] = useState(false);
  const [touched, setTouched] = useState(false);
  const [loadedEdit, setLoadedEdit] = useState(false);

  useEffect(() => {
    if (me) setShowName(me.sales_visibility !== 'none');
  }, [me]);
  useEffect(() => {
    if (!editId || loadedEdit) return;
    sapi.listing(editId).then((l) => {
      setPhotos(l.images);
      setTitle(l.title);
      setCategory(l.category || '');
      setType(l.type_name || '');
      setSize(l.size || '');
      setCondition(l.condition || '');
      setPrice(l.price ? String(l.price) : '');
      setBrand(l.brand || '');
      setColor(l.color || '');
      setGender(l.gender || '');
      setDescription(l.description || '');
      setSwap(l.is_exchangeable);
      setWants(l.swap_wants || { any: true });
      setOffers(l.allow_offers);
      setShowName(l.show_name);
      setHand(l.hand_delivery);
      setLoadedEdit(true);
    });
  }, [editId, loadedEdit]);
  // "I have the same one": start from another listing's details; photos, price and text are the seller's own.
  useEffect(() => {
    if (editId || !likeId || loadedEdit) return;
    sapi.listing(likeId).then((l) => {
      setTitle(l.title);
      setCategory(l.category || '');
      setType(l.type_name || '');
      setSize(l.size || '');
      setBrand(l.brand || '');
      setColor(l.color || '');
      setGender(l.gender || '');
      setLoadedEdit(true);
    });
  }, [editId, likeId, loadedEdit]);

  useEffect(() => {
    if (type || !title || !category) return;
    const tree = tax?.type_tree[category]?.flatMap(([, l]) => l) ?? [];
    const g = TYPE_GUESS.find(([re, ty]) => re.test(title) && tree.includes(ty));
    if (g) setType(g[1]);
  }, [title, category, tax, type]);

  const { data: hint } = useData(category ? `hint:${category}:${type}` : null, () => sapi.priceHint(category, type || undefined));
  const sizes = tax?.sizes[category] ?? [];
  const tree = category ? tax?.type_tree[category] ?? [] : [];
  const missing = [
    !photos.length && t('a photo', 'fotoğraf'),
    !title.trim() && t('a title', 'başlık'),
    !category && t('a category', 'kategori'),
    !condition && t('the condition', 'durum'),
    !(Number(price) >= 20) && t('a price (₺20+)', 'fiyat (en az ₺20)'),
  ].filter(Boolean) as string[];
  const net = Number(price) ? Number(price) * (1 - (tax?.commission_rate ?? 0.1)) : 0;
  const handBlocked = me?.no_listing_messages
    ? t('Off while “Don’t take messages about my listings” is on.', '“İlanlarım hakkında mesaj alma” açıkken kapalı.')
    : !me?.district
      ? t('Set your neighbourhood first.', 'Önce semtini seç.')
      : null;

  const preview: Listing = {
    id: 'preview',
    title: title || t('Title', 'Başlık'),
    brand: brand || null,
    category: category || null,
    type_name: type || null,
    gender: gender || null,
    size: size || null,
    color: color || null,
    condition: condition || null,
    price: Number(price) || 0,
    compare_at_price: null,
    discount_pct: 0,
    images: photos,
    status: 'active',
    item_state: swap ? 'sale_swap' : 'sale',
    for_sale: true,
    is_exchangeable: swap,
    swap_value: Number(price) || 0,
    swap_wants: wants,
    allow_offers: offers,
    hand_delivery: hand,
    ships_today: false,
    is_new_stock: false,
    seller_hidden: !showName,
    seller: showName && me ? me : null,
    seller_rating: me ? { avg: me.rating_avg, count: me.rating_count, sales: me.sales_count } : null,
    seller_takes_messages: true,
    on_vacation: false,
    place: me?.district ? { district: showName ? me.district : null, city: me.city || '', km: null, other_side: false, same_city: true } : null,
    favourited: false,
    is_mine: false,
    show_name: showName,
    likes_count: 0,
    views_count: 0,
    created_at: new Date().toISOString(),
  };

  const submit = async () => {
    setTouched(true);
    if (missing.length) {
      toast.error(t(`Add ${missing.join(', ')}.`, `Eksik: ${missing.join(', ')}.`));
      return;
    }
    setBusy(true);
    const body = {
      image_urls: photos,
      title,
      category,
      type_name: type || null,
      size: size || null,
      condition,
      price: Number(price),
      brand: brand || null,
      color: color || null,
      gender: gender || null,
      description: description || null,
      is_exchangeable: swap,
      item_state: swap ? 'sale_swap' : 'sale',
      swap_wants: swap ? wants : null,
      swap_value: swap ? Number(price) : null,
      allow_offers: offers,
      show_name: showName,
      hand_delivery: hand && !handBlocked,
      ...(editId ? { status: 'active' } : {}),
    };
    try {
      const l = editId ? await sapi.updateListing(editId, body) : await sapi.createListing(body);
      setDone(l);
      void refresh();
      window.scrollTo({ top: 0 });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <div className="g-card g-card-pad g-published">
        <CheckCircle2 size={44} className="g-petrol" />
        <h1>{editId ? t('Listing updated', 'İlan güncellendi') : t('Your listing is live', 'İlanın yayında')}</h1>
        <p className="g-muted">{t('It shows in the Shop and in My items until it’s sold.', 'Satılana kadar Mağaza’da ve Eşyam’da görünür.')}</p>
        <div style={{ maxWidth: 220, margin: '18px auto' }}>
          <ProductCard listing={done} showSeller={false} />
        </div>
        <div className="g-row-wrap" style={{ justifyContent: 'center' }}>
          <Link className="g-btn g-btn-ink" href={`/social/product/${done.id}`}>
            <Eye size={16} /> {t('View listing', 'İlanı gör')}
          </Link>
          <button
            className="g-btn g-btn-soft"
            onClick={() => {
              void navigator.clipboard?.writeText(`${location.origin}/social/product/${done.id}`);
              toast.success(t('Link copied', 'Bağlantı kopyalandı'));
            }}
          >
            {t('Copy link', 'Bağlantıyı kopyala')}
          </button>
          <button className="g-btn g-btn-soft" onClick={() => router.push('/social/create?type=listing&n=' + Date.now())}>
            {t('Sell another', 'Bir tane daha sat')}
          </button>
        </div>
      </div>
    );

  return (
    <div className="g-create">
      <div className="g-card g-card-pad g-create-form">
        <PhotoPicker value={photos} onChange={setPhotos} />
        {touched && !photos.length && <p className="g-error">{t('Add at least one photo.', 'En az bir fotoğraf ekle.')}</p>}

        <div className="g-field">
          <label className="g-label" htmlFor="f-title">
            {t('Title', 'Başlık')} <em>*</em>
          </label>
          <input id="f-title" className="g-input" maxLength={90} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('e.g. Levi’s vintage denim jacket', 'Örn. Levi’s vintage denim ceket')} aria-invalid={touched && !title.trim()} />
        </div>
        <div className="g-grid-2">
          <div className="g-field">
            <label className="g-label" htmlFor="f-cat">
              {t('Category', 'Kategori')} <em>*</em>
            </label>
            <select
              id="f-cat"
              className="g-select"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setType('');
                setSize('');
              }}
              aria-invalid={touched && !category}
            >
              <option value="">{t('Choose', 'Seç')}</option>
              {(tax?.categories ?? []).map((c) => (
                <option key={c} value={c}>
                  {tCategory(c, locale)}
                </option>
              ))}
            </select>
          </div>
          <div className="g-field">
            <label className="g-label" htmlFor="f-type">{t('Type', 'Tür')}</label>
            <select id="f-type" className="g-select" value={type} onChange={(e) => setType(e.target.value)} disabled={!category}>
              <option value="">{t('Choose', 'Seç')}</option>
              {tree.map(([g, list]) => (
                <optgroup key={g} label={tType(g, locale)}>
                  {list.map((x) => (
                    <option key={x} value={x}>
                      {tType(x, locale)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>
        {sizes.length > 0 && (
          <div className="g-field">
            <span className="g-label">{category === 'Ayakkabı' ? t('Shoe size', 'Numara') : t('Size', 'Beden')}</span>
            <div className="g-chips">
              {sizes.map((s) => (
                <button type="button" key={s} className={`g-chip ${size === s ? 'on' : ''}`} onClick={() => setSize(size === s ? '' : s)}>
                  {s}
                </button>
              ))}
            </div>
            <span className="g-help">{t('Buyers filter by type and size.', 'Alıcılar türe ve bedene göre süzer.')}</span>
          </div>
        )}
        <div className="g-field">
          <span className="g-label">
            {t('Condition', 'Durum')} <em>*</em>
          </span>
          <div className="g-chips">
            {(tax?.conditions ?? []).map((c) => (
              <button type="button" key={c} className={`g-chip ${condition === c ? 'on' : ''}`} onClick={() => setCondition(c)}>
                {tCondition(c, locale)}
              </button>
            ))}
          </div>
        </div>
        <div className="g-field">
          <label className="g-label" htmlFor="f-price">
            {t('Price', 'Fiyat')} (₺) <em>*</em>
          </label>
          <div className="g-input-wrap">
            <span className="g-input-affix">₺</span>
            <input id="f-price" className="g-input affixed" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))} aria-invalid={touched && !(Number(price) >= 20)} />
          </div>
          <span className="g-help">
            {t(`Commission ${Math.round((tax?.commission_rate ?? 0.1) * 100)}%`, `Komisyon %${Math.round((tax?.commission_rate ?? 0.1) * 100)}`)}
            {net ? ` · ${t('You receive', 'Eline geçecek')} ${money(net, locale)}` : ''}
          </span>
        </div>
        <div className="g-hint-box">
          {!category ? (
            t('Choose a category and we’ll suggest a price from similar items.', 'Kategori seçince benzer ürünlere göre fiyat önereceğiz.')
          ) : hint ? (
            <>
              <span>{t('Similar items sell for', 'Benzer ürünler')} </span>
              <div className="g-chips" style={{ marginTop: 8 }}>
                {[
                  [hint.low, t('Sell fast', 'Hızlı sat')],
                  [hint.mid, t('Suggested', 'Önerilen')],
                  [hint.high, t('Highest', 'En yüksek')],
                ].map(([v, label]) => (
                  <button type="button" key={String(label)} className="g-chip outline" onClick={() => setPrice(String(Math.round(Number(v))))}>
                    {label} · {money(Number(v), locale)}
                  </button>
                ))}
              </div>
              <span className="g-help" style={{ display: 'block', marginTop: 6 }}>
                {t(`Based on ${hint.sample} ${tCategory(category, locale).toLowerCase()} listings`, `${hint.sample} benzer ilana göre`)}
              </span>
            </>
          ) : (
            t('Not enough similar items to suggest a price yet.', 'Fiyat önermek için henüz yeterli benzer ilan yok.')
          )}
        </div>

        <div className="g-toggles">
          <div className="g-switch-row">
            <span>
              <b>{t('Also open to swap', 'Takasa da açık')}</b>
              <small>{t('Stays on sale and also gets swap offers', 'Satışta kalır, takas teklifi de alır')}</small>
            </span>
            <Switch checked={swap} onChange={setSwap} label={t('Open to swap', 'Takasa açık')} />
          </div>
          {swap && (
            <div className="g-card-soft" style={{ padding: 14, margin: '0 0 12px' }}>
              <b style={{ display: 'block', marginBottom: 10 }}>
                <ArrowLeftRight size={15} style={{ verticalAlign: -2 }} /> {t('What do you accept in return?', 'Karşılığında ne kabul ediyorsun?')}
              </b>
              <WantsEditor value={wants} onChange={setWants} tax={tax} sameCategory={category || null} />
            </div>
          )}
          <div className="g-switch-row">
            <span>
              <b>{t('Show my name on this listing', 'Bu ilanda adımı göster')}</b>
              <small>
                {showName
                  ? t('Buyers see your name and profile.', 'Alıcılar adını ve profilini görür.')
                  : t('Buyers only see “Seller ★ rating”. It won’t appear on your profile.', 'Alıcılar yalnızca “Satıcı ★ puan” görür. Profilinde görünmez.')}
              </small>
            </span>
            <Switch checked={showName} onChange={setShowName} label={t('Show my name', 'Adımı göster')} />
          </div>
          <div className="g-switch-row">
            <span>
              <b>{t('Open to offers', 'Teklife açık')}</b>
              <small>{t('Buyers can offer a lower price', 'Alıcılar daha düşük fiyat önerebilir')}</small>
            </span>
            <Switch checked={offers} onChange={setOffers} label={t('Open to offers', 'Teklife açık')} />
          </div>
          <div className="g-switch-row">
            <span>
              <b>{t('Hand delivery', 'Elden teslime açık')}</b>
              <small>
                {handBlocked ? (
                  <>
                    {handBlocked}{' '}
                    {!me?.district ? (
                      <button type="button" className="g-link" onClick={() => setLoc(true)}>
                        {t('Choose', 'Seç')}
                      </button>
                    ) : (
                      <Link className="g-link" href="/social/settings?s=privacy">
                        {t('Settings', 'Ayarlar')}
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    {t('Buyers in your city can meet you; paid online, code on handover.', 'Şehrindeki alıcılar buluşabilir; ödeme sitede, teslimde kod.')}
                    {me?.district && (
                      <span className="g-row" style={{ gap: 4, marginTop: 2 }}>
                        <MapPin size={12} /> {me.district}
                      </span>
                    )}
                    {hand && !showName && <span style={{ display: 'block', color: 'var(--warn-fg)' }}>{t('At the meet-up the buyer sees you; your name and profile stay hidden.', 'Buluşmada alıcı seni görür; adın ve profilin gizli kalır.')}</span>}
                  </>
                )}
              </small>
            </span>
            <Switch checked={hand && !handBlocked} onChange={setHand} label={t('Hand delivery', 'Elden teslim')} disabled={Boolean(handBlocked)} />
          </div>
        </div>

        <button type="button" className="g-more-toggle" onClick={() => setMore(!more)} aria-expanded={more}>
          {t('Details (optional)', 'Ayrıntılar (isteğe bağlı)')} <ChevronDown size={16} style={{ transform: more ? 'rotate(180deg)' : 'none' }} />
        </button>
        {more && (
          <div className="g-stack">
            <div className="g-grid-2">
              <div className="g-field">
                <label className="g-label">{t('Brand', 'Marka')}</label>
                <input className="g-input" value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={60} />
              </div>
              <div className="g-field">
                <label className="g-label">{t('Colour', 'Renk')}</label>
                <input className="g-input" value={color} onChange={(e) => setColor(e.target.value)} maxLength={30} />
              </div>
            </div>
            <div className="g-field">
              <span className="g-label">{t('For', 'Cinsiyet')}</span>
              <div className="g-chips">
                {(tax?.genders ?? []).map((g) => (
                  <button type="button" key={g} className={`g-chip ${gender === g ? 'on' : ''}`} onClick={() => setGender(gender === g ? '' : g)}>
                    {tGender(g, locale)}
                  </button>
                ))}
              </div>
            </div>
            <div className="g-field">
              <label className="g-label">{t('Description', 'Açıklama')}</label>
              <textarea className="g-textarea" rows={4} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('Measurements, flaws, why you’re selling…', 'Ölçüler, kusurlar, neden sattığın…')} />
            </div>
          </div>
        )}

        <div className="g-create-foot">
          <span className={missing.length ? 'g-muted g-small' : 'g-petrol g-small g-strong'}>
            {missing.length ? (
              <>
                <CircleAlert size={14} style={{ verticalAlign: -2 }} /> {t(`Missing: ${missing.join(', ')}`, `Eksik: ${missing.join(', ')}`)}
              </>
            ) : (
              <>
                <CheckCircle2 size={14} style={{ verticalAlign: -2 }} /> {t('Ready to publish', 'Yayına hazır')}
              </>
            )}
          </span>
          <button className="g-btn g-btn-ink g-btn-lg" onClick={() => void submit()} disabled={busy}>
            {editId ? t('Save and publish', 'Kaydet ve yayınla') : t('Publish', 'Yayınla')}
          </button>
        </div>
      </div>
      <aside className="g-create-preview">
        <b>{t('This is how it shows in the Shop', 'Mağazada böyle görünecek')}</b>
        <div style={{ marginTop: 12, maxWidth: 300 }}>
          {photos.length ? <ProductCard listing={preview} href="#" /> : <div className="g-preview-empty" />}
        </div>
        {!showName && (
          <p className="g-note" style={{ marginTop: 12 }}>
            <Lock size={15} /> {t('Your name isn’t shown on this listing.', 'Bu ilanda adın görünmüyor.')}
          </p>
        )}
      </aside>
      <LocationPicker open={loc} onClose={() => setLoc(false)} />
    </div>
  );
}

function PostForm({ kind }: { kind: 'post' | 'reel' | 'story' }) {
  const { t, locale } = useT();
  const router = useRouter();
  const { me } = useSocial();
  const [mode, setMode] = useState<'photo' | 'text'>('photo');
  const [media, setMedia] = useState<string[]>([]);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [bg, setBg] = useState('ink');
  const [products, setProducts] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<'everyone' | 'followers'>('everyone');
  const [hideLikes, setHideLikes] = useState(false);
  const [comments, setComments] = useState(true);
  const [busy, setBusy] = useState(false);
  const { data: items } = useData(me ? 'items' : null, () => sapi.items());
  const taggable = useMemo(() => (items ?? []).filter((i) => i.status === 'active' && i.show_name), [items]);

  const submit = async () => {
    setBusy(true);
    try {
      if (kind === 'story') {
        await sapi.createStory({ media_url: media[0], caption: caption || undefined, product_id: products[0] });
        toast.success(t('Story shared', 'Hikâye paylaşıldı'));
        router.push('/social');
        return;
      }
      const isVideo = (u: string) => /\.(mp4|mov|webm)(\?|$)/i.test(u) || u.includes('/video/');
      const post = await sapi.createPost({
        kind: kind === 'reel' ? 'reel' : mode === 'text' ? 'text' : 'photo',
        caption,
        location: location || null,
        text_bg: bg,
        media: kind === 'reel' ? media.filter((u) => !isVideo(u)) : media,
        video_url: kind === 'reel' ? media.find(isVideo) ?? null : null,
        product_ids: products,
        visibility,
        hide_likes: hideLikes,
        comments_enabled: comments,
      });
      toast.success(kind === 'reel' ? t('Reel shared', 'Reel paylaşıldı') : t('Post shared', 'Gönderi paylaşıldı'));
      router.push(kind === 'reel' ? '/social/reels' : `/social?post=${post.id}`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const ready = kind === 'post' && mode === 'text' ? caption.trim().length > 0 : media.length > 0;

  return (
    <div className="g-create">
      <div className="g-card g-card-pad g-create-form">
        {kind === 'post' && (
          <div className="g-seg" style={{ alignSelf: 'flex-start' }}>
            <button role="tab" aria-selected={mode === 'photo'} onClick={() => setMode('photo')}>
              {t('Photos', 'Fotoğraf')}
            </button>
            <button role="tab" aria-selected={mode === 'text'} onClick={() => setMode('text')}>
              <Type size={15} /> {t('Text', 'Yazı')}
            </button>
          </div>
        )}
        {mode === 'text' && kind === 'post' ? (
          <>
            <div className="g-post-text" style={{ background: TEXT_BG[bg], aspectRatio: '4 / 3' }}>
              <textarea className="g-text-post-input" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder={t('What’s on your mind?', 'Aklında ne var?')} maxLength={400} />
            </div>
            <div className="g-row">
              {Object.entries(TEXT_BG).map(([k, v]) => (
                <button key={k} type="button" className={`g-bg-dot ${bg === k ? 'on' : ''}`} style={{ background: v }} onClick={() => setBg(k)} aria-label={k} />
              ))}
            </div>
          </>
        ) : (
          <PhotoPicker
            value={media}
            onChange={setMedia}
            max={kind === 'story' ? 1 : kind === 'reel' ? 2 : 8}
            accept={kind === 'reel' ? 'video/*,image/*' : 'image/*'}
            label={kind === 'reel' ? t('Add a video', 'Video ekle') : kind === 'story' ? t('Add a photo', 'Fotoğraf ekle') : undefined}
          />
        )}
        {!(mode === 'text' && kind === 'post') && (
          <div className="g-field">
            <label className="g-label">{kind === 'story' ? t('Text on the story (optional)', 'Hikâye yazısı (isteğe bağlı)') : t('Caption', 'Açıklama')}</label>
            <textarea className="g-textarea" rows={3} maxLength={2200} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder={t('Write a caption… #tags and @mentions work', 'Açıklama yaz… #etiket ve @kişi kullanabilirsin')} />
          </div>
        )}
        {kind !== 'story' && (
          <div className="g-field">
            <label className="g-label">{t('Location (optional)', 'Konum (isteğe bağlı)')}</label>
            <div className="g-input-wrap">
              <MapPin size={17} />
              <input className="g-input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t('e.g. Moda, Kadıköy', 'Örn. Moda, Kadıköy')} />
            </div>
          </div>
        )}
        {taggable.length > 0 && (
          <div className="g-field">
            <span className="g-label">{kind === 'story' ? t('Add an item (optional)', 'Ürün ekle (isteğe bağlı)') : t('Tag your items (optional)', 'Ürünlerini etiketle (isteğe bağlı)')}</span>
            <div className="g-tag-pick">
              {taggable.map((i) => {
                const on = products.includes(i.id);
                return (
                  <button
                    key={i.id}
                    type="button"
                    className={on ? 'on' : ''}
                    onClick={() => setProducts(on ? products.filter((x) => x !== i.id) : kind === 'story' ? [i.id] : [...products, i.id].slice(0, 5))}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.images[0]} alt="" />
                    <span className="g-ellipsis">{i.title}</span>
                    <small>{money(i.price, locale)}</small>
                  </button>
                );
              })}
            </div>
            <span className="g-help">{t('Listings with your name hidden can’t be tagged.', 'Adının gizli olduğu ilanlar etiketlenemez.')}</span>
          </div>
        )}
        {kind !== 'story' && (
          <div className="g-toggles">
            <div className="g-switch-row">
              <span>
                <b>{t('Only followers can see', 'Sadece takipçilerim görsün')}</b>
                <small>{t('Otherwise everyone can see it', 'Kapalıysa herkes görebilir')}</small>
              </span>
              <Switch checked={visibility === 'followers'} onChange={(v) => setVisibility(v ? 'followers' : 'everyone')} label="" />
            </div>
            <div className="g-switch-row">
              <span>
                <b>{t('Hide like count', 'Beğeni sayısını gizle')}</b>
              </span>
              <Switch checked={hideLikes} onChange={setHideLikes} label="" />
            </div>
            <div className="g-switch-row">
              <span>
                <b>{t('Allow comments', 'Yorumlara izin ver')}</b>
              </span>
              <Switch checked={comments} onChange={setComments} label="" />
            </div>
          </div>
        )}
        <div className="g-create-foot">
          <span />
          <button className="g-btn g-btn-ink g-btn-lg" disabled={!ready || busy} onClick={() => void submit()}>
            {t('Share', 'Paylaş')}
          </button>
        </div>
      </div>
    </div>
  );
}

function ItemForm() {
  const { t } = useT();
  const router = useRouter();
  const [photos, setPhotos] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await sapi.createListing({ status: 'draft', image_urls: photos, title: title || null });
      toast.success(t('Added to My items. Only you can see it.', 'Eşyam’a eklendi. Sadece sen görürsün.'));
      router.push('/social/account?s=items');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="g-page-narrow" style={{ maxWidth: 560 }}>
      <div className="g-card g-card-pad g-create-form">
        <p className="g-muted">{t('Just a photo is enough. Decide later whether to sell, swap or keep it.', 'Sadece fotoğraf yeterli. Satıp satmayacağına, takasa koyup koymayacağına sonra karar ver.')}</p>
        <PhotoPicker value={photos} onChange={setPhotos} max={4} />
        <div className="g-field">
          <label className="g-label">{t('Name (optional)', 'Ad (isteğe bağlı)')}</label>
          <input className="g-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('e.g. Cream knit sweater', 'Örn. Krem triko kazak')} />
        </div>
        <div className="g-create-foot">
          <span className="g-help">
            <Lock size={13} style={{ verticalAlign: -2 }} /> {t('Missing info · only you see it', 'Bilgi eksik · sadece sen görürsün')}
          </span>
          <button className="g-btn g-btn-ink g-btn-lg" disabled={!photos.length || busy} onClick={() => void save()}>
            {t('Add to my items', 'Eşyama ekle')}
          </button>
        </div>
      </div>
    </div>
  );
}

function CreateInner() {
  const { t } = useT();
  const params = useSearchParams();
  const { me, meLoading } = useSocial();
  const kind = (params.get('type') as Kind) || 'listing';
  const edit = params.get('edit');
  const titles: Record<Kind, [string, string, string, string]> = {
    listing: ['Sell an item', 'Ürün sat', 'Shows in the Shop and My items until it’s sold.', 'Satmak istediğin parça. Mağaza’da ve Eşyam’da görünür, satılana kadar kalır.'],
    post: ['New post', 'Yeni gönderi', 'Photos or a text post for your followers.', 'Takipçilerin için fotoğraf ya da yazı.'],
    reel: ['New reel', 'Yeni reel', 'A short vertical video.', 'Kısa dikey video.'],
    story: ['New story', 'Yeni hikâye', 'Disappears after 24 hours.', '24 saat sonra kaybolur.'],
    item: ['Add to my items', 'Eşyama ekle', 'Everything you own, in one place.', 'Sahip olduğun her şey tek yerde.'],
  };
  if (!meLoading && !me) return <LoginWall title={t('Log in to share or sell', 'Paylaşmak ya da satmak için giriş yap')} body={t('Create an account in seconds.', 'Saniyeler içinde hesap aç.')} />;
  const [en, tr, den, dtr] = titles[kind];
  return (
    <div className="g-page">
      <div className="g-ph">
        <div>
          <h1>{edit ? t('Edit listing', 'İlanı düzenle') : t(en, tr)}</h1>
          <p>{t(den, dtr)}</p>
        </div>
        <Link href="/social?sell=1" className="g-btn g-btn-soft">
          <Repeat size={16} /> {t('Share something else', 'Başka bir şey paylaş')}
        </Link>
      </div>
      {kind === 'listing' ? <SellForm key={params.get('n') ?? edit ?? params.get('like') ?? 'new'} editId={edit} likeId={params.get('like')} /> : kind === 'item' ? <ItemForm /> : <PostForm kind={kind} />}
    </div>
  );
}

export default function CreatePage() {
  return (
    <Suspense fallback={null}>
      <CreateInner />
    </Suspense>
  );
}
