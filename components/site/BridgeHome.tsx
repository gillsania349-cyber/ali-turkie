'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, Star } from 'lucide-react';
import { useUi } from '@/components/i18n/UiText';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchNewArrivals, selectNewArrivals, shouldFetchNewArrivals } from '@/store/slices/newArrivalsSlice';
import { getWholesaleProductImageUrl } from '@/lib/wholesale/product-images';
import { useRetailCatalog } from '@/lib/retail/use-catalog';
import { brandLabel, productImage } from '@/lib/retail/occasions';
import { sapi } from '@/lib/social2/api';
import { useData } from '@/lib/social2/hooks';
import { LAST_WORLD_KEY, WORLD_HOME, type World } from './site-chrome';
import { WorldGlyph } from './WorldGlyph';
import WorldLink from './WorldLink';
import { GRID, IMG, MODELS, PRICES, U, W, modelHref, searchHref, tl, type Cat } from './models';
import { Ph, SecHead } from './world-home';
import '@/app/gp-world.css';

/* ------------------------------------------------------------------ */
/* Sample data from the v4.15 bridge page. Prices are illustrative     */
/* "from" prices; every row opens that world's search for the model.   */
/* ------------------------------------------------------------------ */

type Ui = (en: string, tr: string) => string;

function worldName(ui: Ui, w: World) {
  return w === 't' ? ui('Wholesale', 'Toptan') : w === 'p' ? ui('Retail', 'Perakende') : ui('Social', 'Sosyal');
}

/** The three prices of one model: wholesale per piece, new from a store, second-hand. */
function rows(ui: Ui, cat: Cat, short: boolean) {
  const C = PRICES[cat];
  const pack = Number(C.t[1].match(/\d+/)?.[0] || 6);
  const per = C.t[0] / pack;
  const unit = C.shoe ? ui('pair', 'çift') : ui('pc', 'adet');
  const save = Math.round((1 - C.s[0] / C.p[0]) * 100);
  const packLabel = ui(C.t[2], C.t[1]);
  return {
    t: {
      sub: short ? `${packLabel} ${tl(C.t[0])}` : `${packLabel} ${tl(C.t[0])} · ${C.t[3]} ${ui('options', 'seçenek')}`,
      price: tl(per),
      unit: `/${unit}`,
    },
    p: {
      sub: short
        ? ui(`New · ${C.p[1]} stores`, `Yeni · ${C.p[1]} mağaza`)
        : ui(`New, single ${C.shoe ? 'pair' : 'piece'} · in ${C.p[1]} stores`, `Yeni, tek ${C.shoe ? 'çift' : 'parça'} · ${C.p[1]} mağazada`),
      price: tl(C.p[0]),
      unit: ui('+', '’den'),
    },
    s: {
      sub: short
        ? ui(`Second-hand · ${save}% cheaper`, `İkinci el · %${save} ucuz`)
        : ui(`${C.s[1]} similar second-hand listings · ${save}% cheaper than new`, `${C.s[1]} benzer ikinci el ilan · yenisinden %${save} ucuz`),
      price: tl(C.s[0]),
      unit: ui('+', '’den'),
    },
  } as Record<World, { sub: string; price: string; unit: string }>;
}

/* ------------------------------------------------------------------ */
/* Hero: "same product, three prices" with the model of the week       */
/* ------------------------------------------------------------------ */

function Hero() {
  const ui = useUi();
  const [i, setI] = useState(0);
  const [last, setLast] = useState<World | null>(null);
  const touched = useRef(false);
  const spot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const v = localStorage.getItem(LAST_WORLD_KEY);
      if (v === 't' || v === 'p' || v === 's') setLast(v);
    } catch {
      /* storage blocked */
    }
  }, []);

  // The spotlight moves to the next model every 6 s until a model is picked.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (touched.current || document.visibilityState !== 'visible' || spot.current?.matches(':hover')) return;
      setI((n) => (n + 1) % MODELS.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

  const pick = (n: number) => {
    touched.current = true;
    setI(n);
  };

  const M = MODELS[i];
  const name = ui(M.name[0], M.name[1]);
  const R = rows(ui, M.cat, false);
  const loc = (w: World) => (w === 't' ? ui('in wholesale', 'Toptanda') : w === 'p' ? ui('in retail', 'Perakendede') : ui('in social', 'Sosyalde'));

  return (
    <section className="gpk-hero">
      <div className="gps-wrap gpk-in">
        <div className="gpk-l">
          {last ? (
            <WorldLink w={last} href={WORLD_HOME[last]} className="gpk-res" data-w={last}>
              <span className="gpk-ri">
                <WorldGlyph world={last} size={13} />
              </span>
              {ui('Welcome back ·', 'Tekrar hoş geldin ·')}
              <b>{ui(`Continue ${loc(last)} where you left off`, `${loc(last)} kaldığın yerden devam et`)}</b>
              <ArrowRight size={14} strokeWidth={2.4} />
            </WorldLink>
          ) : null}
          <p className="gpk-k">{ui('The digital bazaar of Gedikpaşa', 'Gedikpaşa’nın dijital çarşısı')}</p>
          <h1>
            {ui('Same product.', 'Aynı ürün.')}
            <br />
            {ui('Three prices.', 'Üç fiyat.')}
          </h1>
          <p className="gpk-s">
            {ui(
              'Every model has three ways: buy it new for yourself, buy it second-hand from someone, or buy a series for your shop. Whichever suits you.',
              'Her modelin üç yolu var: kendine yenisini al, birinin elinden ikinci elini al ya da dükkânına seri al. Hangisi sana uyuyorsa.',
            )}
          </p>
          <div className="gpk-q">
            <span>{ui('Pick a model', 'Model seç')}</span>
            <div className="gpk-m">
              {MODELS.map((m, n) => (
                <button key={m.cat} type="button" className={n === i ? 'on' : undefined} aria-pressed={n === i} onClick={() => pick(n)}>
                  <Ph src={U(m.img, 68, 68)} />
                  {ui(m.chip[0], m.chip[1])}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="gpk-spot" ref={spot}>
          <div className="gpk-ph">
            <WorldLink w="p" href={modelHref('p', M.slug)} className="gpk-ph-a" aria-label={`${name} · ${worldName(ui, 'p')}`} />
            <Ph src={U(M.img, 620, 500)} alt={name} eager />
            <span className="gpk-tag">
              <Star size={13} fill="currentColor" strokeWidth={0} />
              {ui('Model of the week', 'Haftanın modeli')}
            </span>
            <div className="gpk-dots">
              {MODELS.map((m, n) => (
                <button key={m.cat} type="button" className={n === i ? 'on' : undefined} aria-label={ui(m.chip[0], m.chip[1])} onClick={() => pick(n)} />
              ))}
            </div>
          </div>
          <div className="gpk-b" key={M.cat}>
            <h3>{name}</h3>
            <p>{ui('Made in Gedikpaşa · on sale in all three worlds', 'Gedikpaşa üretimi · üç dünyada satışta')}</p>
            <div className="gpk-rows">
              {W.map((w) => (
                <WorldLink key={w} w={w} href={modelHref(w, M.slug)} className="gpk-row" data-w={w}>
                  <span className="gpk-ic">
                    <WorldGlyph world={w} size={15} />
                  </span>
                  <span>
                    <b>{worldName(ui, w)}</b>
                    <small>{R[w].sub}</small>
                  </span>
                  <strong>
                    {R[w].price}
                    <small>{R[w].unit}</small>
                  </strong>
                  <ChevronRight size={18} strokeWidth={2.4} />
                </WorldLink>
              ))}
            </div>
            <p className="gpk-hint">{ui('Tap a price to open that world.', 'Bir fiyata dokun, o dünyadaki ürün sayfası açılsın.')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Most viewed models: three prices on every card                      */
/* ------------------------------------------------------------------ */

function ModelGrid() {
  const ui = useUi();
  return (
    <section className="gpw-sec">
      <div className="gps-wrap">
        <SecHead
          title={ui('Most viewed models this week', 'Bu hafta çok bakılan modeller')}
          sub={ui('Three prices of every model side by side; tap one to open it in that world.', 'Her modelin üç fiyatı yan yana; birine dokun, o dünyada açılsın.')}
        />
        <div className="gpk-grid">
          {GRID.map((g) => {
            const R = rows(ui, g.cat, true);
            const name = ui(g.name[0], g.name[1]);
            return (
              <article key={g.img} className="gpk-card">
                <WorldLink w="p" href={modelHref('p', g.slug)} tabIndex={-1} aria-hidden="true">
                  <Ph src={U(g.img, 400, 300)} alt={name} />
                </WorldLink>
                <div className="gpk-card-b">
                  <h3>
                    <WorldLink w="p" href={modelHref('p', g.slug)}>{name}</WorldLink>
                  </h3>
                  <div className="gpk-rows gpk-rows--sm">
                    {W.map((w) => (
                      <WorldLink key={w} w={w} href={modelHref(w, g.slug)} className="gpk-r" data-w={w}>
                        <i />
                        <span>
                          <b>{worldName(ui, w)}</b>
                          <small>{R[w].sub}</small>
                        </span>
                        <strong>
                          {R[w].price}
                          <small>{R[w].unit}</small>
                        </strong>
                      </WorldLink>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Today from every world: real items first, samples fill the rest     */
/* ------------------------------------------------------------------ */

type Mini = { key: string; href: string; img?: string | null; brand?: string; name: string; price: string; old?: string; note?: string; red?: boolean };

const SAMPLE: Record<World, Array<Omit<Mini, 'key' | 'href'> & { q: string }>> = {
  t: [
    { img: U(IMG.lfSiyah, 128, 160), name: 'Hakiki deri loafer', price: tl(1140), note: '6’lı seri · tanesi ₺190', q: 'loafer' },
    { img: U(IMG.bot3, 128, 160), name: 'Hakiki deri kışlık bot', price: tl(2280), note: '6’lı seri · tanesi ₺380', q: 'bot' },
    { img: U(IMG.tKatli, 128, 160), name: 'Penye basic tişört', price: tl(1080), note: '12’li paket · tanesi ₺90', q: 'tişört' },
  ],
  p: [
    { img: U(IMG.bot2, 128, 160), brand: 'Kuzey', name: 'Bağcıklı hakiki deri kışlık bot', price: tl(779), old: tl(1299), red: true, q: 'bot' },
    { img: U(IMG.mKot, 128, 160), brand: 'Mavi Tekstil', name: 'Unisex taşlanmış kot ceket', price: tl(539), old: tl(899), red: true, q: 'kot ceket' },
    { img: U(IMG.cKahve, 128, 160), brand: 'Yıldız Çanta', name: 'Kahverengi deri el çantası', price: tl(719), old: tl(1199), red: true, q: 'çanta' },
  ],
  s: [
    { img: U(IMG.mDeriYatak, 128, 160), name: 'Siyah deri ceket, 2 kez giyildi', price: tl(1150), note: 'Az kullanılmış · pazarlık olur', q: 'deri ceket' },
    { img: U(IMG.lfPenny, 128, 160), name: 'Süet penny loafer', price: tl(450), note: 'Çok iyi · pazarlık olur', q: 'loafer' },
    { img: U(IMG.cBeyaz, 128, 160), name: 'Beyaz omuz çantası', price: tl(380), note: 'Yeni gibi', q: 'çanta' },
  ],
};

function fill(w: World, real: Mini[]): Mini[] {
  const out = real.slice(0, 3);
  for (const s of SAMPLE[w]) {
    if (out.length >= 3) break;
    out.push({ ...s, key: `sample-${w}-${s.q}-${out.length}`, href: searchHref(w, s.q) });
  }
  return out;
}

function TodayCols() {
  const ui = useUi();
  const dispatch = useAppDispatch();
  const wsNew = useAppSelector(selectNewArrivals);
  const wsFetch = useAppSelector(shouldFetchNewArrivals);
  useEffect(() => {
    if (wsFetch) dispatch(fetchNewArrivals());
  }, [dispatch, wsFetch]);
  const { products: catalog } = useRetailCatalog();
  const { data: shop } = useData('bridge-shop', () => sapi.shop({ sort: 'recommended', limit: 3 }));

  const cols = useMemo(() => {
    const t: Mini[] = (wsNew as unknown as Array<Record<string, any>>).slice(0, 3).map((p) => {
      const base = Number(p.wholesale_price || 0);
      const off = Number(p.sale_percentage || 0);
      const moq = Number(p.min_order_quantity || 1);
      return {
        key: `t-${p.id}`,
        href: `/wholesale/products/${p.slug || p.id}`,
        img: getWholesaleProductImageUrl(p),
        name: String(p.name || ''),
        price: tl(off > 0 ? base * (1 - off / 100) : base),
        note: `${ui('per piece', 'adet fiyatı')}${moq > 1 ? ` · ${ui('min.', 'en az')} ${moq}` : ''}`,
      };
    });
    const p: Mini[] = catalog
      .filter((x) => x.old && x.old > x.price)
      .sort((a, b) => (b.old! - b.price) / b.old! - (a.old! - a.price) / a.old!)
      .slice(0, 3)
      .map((x) => ({
        key: `p-${x.id}`,
        href: `/retail/products/${x.slug || x.id}`,
        img: productImage(x),
        brand: x.brand ? brandLabel(x.brand) : undefined,
        name: x.name,
        price: tl(x.price),
        old: x.old ? tl(x.old) : undefined,
        red: true,
      }));
    const s: Mini[] = (shop?.items || []).slice(0, 3).map((l) => ({
      key: `s-${l.id}`,
      href: `/social/product/${l.id}`,
      img: l.images?.[0],
      name: l.title,
      price: tl(l.price),
      note: l.allow_offers ? ui('open to offers', 'pazarlık olur') : undefined,
    }));
    return { t: fill('t', t), p: fill('p', p), s: fill('s', s) };
  }, [wsNew, catalog, shop, ui]);

  const head: Record<World, [string, string]> = {
    t: [ui('New series', 'Yeni gelen seriler'), '/wholesale/new-arrivals'],
    p: [ui('Deals of the day', 'Günün fırsatları'), '/retail/products?sort=sale'],
    s: [ui('New listings', 'Yeni ilanlar'), '/social/shop'],
  };

  return (
    <section className="gpw-sec gpw-sec--band">
      <div className="gps-wrap">
        <SecHead title={ui('Today from every world', 'Her dünyadan bugün')} sub={ui('A pick from each world’s shop window.', 'Üç dünyanın vitrininden birer seçki.')} />
        <div className="gpk-cols">
          {W.map((w) => (
            <div key={w} className="gpk-col" data-w={w}>
              <div className="gpk-col-h">
                <span className="gpk-ic">
                  <WorldGlyph world={w} size={15} />
                </span>
                <span>
                  <b>{worldName(ui, w)}</b>
                  <small>{head[w][0]}</small>
                </span>
                <WorldLink w={w} href={head[w][1]}>
                  {ui('All', 'Tümü')}
                  <ChevronRight size={15} strokeWidth={2.4} />
                </WorldLink>
              </div>
              {cols[w].map((m) => (
                <WorldLink key={m.key} w={w} href={m.href} className="gpk-mini">
                  <Ph src={m.img} alt={m.name} />
                  <div>
                    <p>
                      {m.brand ? <b>{m.brand} </b> : null}
                      {m.name}
                    </p>
                    <span className="gpk-pr">
                      {m.old ? <s>{m.old}</s> : null}
                      <strong className={m.red ? 'red' : undefined}>{m.price}</strong>
                      {m.note ? <small>{m.note}</small> : null}
                    </span>
                  </div>
                </WorldLink>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Who gains from three prices                                          */
/* ------------------------------------------------------------------ */

function Why() {
  const ui = useUi();
  const cards: Array<{ w: World; img: string; h: string; p: string; stats: Array<[string, string]>; cta: string }> = [
    {
      w: 't',
      img: IMG.depoRaf,
      h: ui('If you have a shop or buy to resell', 'Dükkânın varsa ya da alıp satacaksan'),
      p: ui(
        'Buy the series, keep one for yourself, sell the rest on Gedikpascha; see your margin from the retail price up front.',
        'Seriyi al, birini kendine ayır, kalanını Gedikpascha’da sat; kârını perakende fiyatından baştan gör.',
      ),
      stats: [
        ['1.240', ui('verified suppliers', 'doğrulanmış toptancı')],
        ['86.400', ui('series and packs', 'seri ve paket')],
      ],
      cta: ui('Enter Wholesale', 'Toptan’a gir'),
    },
    {
      w: 'p',
      img: IMG.butik,
      h: ui('If you are buying for yourself', 'Kendine alıyorsan'),
      p: ui(
        'Buy it new; see the same model second-hand next to it and pick the cheaper one if you like.',
        'Yenisini al; aynı modelin ikinci elini de yan yana gör, istersen ucuzunu seç.',
      ),
      stats: [
        ['380', ui('brand stores', 'marka mağazası')],
        [ui('Tomorrow', 'Yarın'), ui('at your door', 'kapında teslimat')],
      ],
      cta: ui('Enter Retail', 'Perakende’ye gir'),
    },
    {
      w: 's',
      img: IMG.askiElde,
      h: ui('If you are selling or looking for a bargain', 'Satıyorsan ya da ucuza arıyorsan'),
      p: ui(
        'See the price of the new one and set the right price for your listing, or buy for less than new.',
        'Yenisinin fiyatını görerek ilanına doğru fiyatı koy ya da yenisinden ucuza al.',
      ),
      stats: [
        ['12', ui('live streams now', 'canlı yayın şu an')],
        ['48.000', ui('active listings', 'aktif ilan')],
      ],
      cta: ui('Enter Social', 'Sosyal’e gir'),
    },
  ];
  return (
    <section className="gpw-sec">
      <div className="gps-wrap">
        <SecHead
          title={ui('Who gains from three prices?', 'Üç fiyat kime ne kazandırır?')}
          sub={ui('Whichever way you came, the other two prices are always next to you.', 'Hangi yoldan geldiysen, öteki iki fiyat hep yanında.')}
        />
        <div className="gpk-why">
          {cards.map((c) => (
            <div key={c.w} className="gpk-w" data-w={c.w}>
              <Ph src={U(c.img, 560, 300)} alt={worldName(ui, c.w)} />
              <div className="gpk-w-b">
                <span className="gpw-pill">
                  <i />
                  {worldName(ui, c.w)}
                </span>
                <b>{c.h}</b>
                <p>{c.p}</p>
                <div className="gpk-w-s">
                  {c.stats.map(([n, l]) => (
                    <span key={l}>
                      <b>{n}</b>
                      {l}
                    </span>
                  ))}
                </div>
                <WorldLink w={c.w} href={WORLD_HOME[c.w]} className={`gps-btn gps-btn-${c.w}`}>
                  {c.cta}
                  <ArrowRight size={15} strokeWidth={2.4} />
                </WorldLink>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The bridge page (/): belongs to no world and leads into all three. */
export default function BridgeHome() {
  return (
    <div className="gpw gpk">
      <Hero />
      <ModelGrid />
      <TodayCols />
      <Why />
    </div>
  );
}
