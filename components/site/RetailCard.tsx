'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useDispatch } from 'react-redux';
import { Check, Heart, ShoppingBag, Truck, X } from 'lucide-react';
import { useUi } from '@/components/i18n/UiText';
import { brandLabel, colorHex, colorLabel, formatTry, productImage, type DemoProduct } from '@/lib/retail/occasions';
import { addToGuestRetailCart } from '@/store/slices/retailCartSlice';
import type { AppDispatch } from '@/store/store';
import { showCartToast } from '@/lib/retail/cart-toast';
import { loadFavs, saveFavs, subscribeFavs } from '@/lib/retail/favs';
import { Ph, Stars } from './world-home';

const FREE_SHIP = 500;
const key = (s: string | number) => String(s);

/**
 * Retail product card in the v4.15 design. Same behaviour as DemoProductCard:
 * favourites, quick add with colour and size, cart toast and ad tracking.
 */
export default function RetailCard({ product, showStock = false }: { product: DemoProduct; showStock?: boolean }) {
  const ui = useUi();
  const dispatch = useDispatch<AppDispatch>();
  const slug = product.slug || product.id;
  const href = `/retail/products/${slug}`;
  const disc = product.old && product.old > product.price ? Math.round((1 - product.price / product.old) * 100) : 0;
  const colors = product.colors || [];
  const sizes = product.sizes || [];
  const soldout = new Set((product.soldout || []).map(key));
  const hasPicker = sizes.length > 0 || colors.length > 1;
  const isShoe = product.cat === 'ayakkabi' || typeof sizes[0] === 'number';

  const [faved, setFaved] = useState(false);
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState(colors[0]?.key || '');
  const [flash, setFlash] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const sync = () => setFaved(loadFavs().includes(product.id));
    sync();
    return subscribeFavs(sync);
  }, [product.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDoc = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDoc);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDoc);
    };
  }, [open]);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const toggleFav = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = loadFavs();
    const i = next.indexOf(product.id);
    if (i >= 0) next.splice(i, 1);
    else next.push(product.id);
    saveFavs(next);
    setFaved(i < 0);
  };

  const addToBag = (size: string | null, pickedColor: string) => {
    const combo = [pickedColor, size].filter(Boolean).join('-') || undefined;
    dispatch(
      addToGuestRetailCart({
        productId: product.id,
        quantity: 1,
        combinationKey: combo,
        unitPrice: product.price,
        productName: product.name,
        productSlug: slug,
        productImage: productImage(product),
        brandName: brandLabel(product.brand),
        variationSelections: {
          ...(pickedColor ? { colour: colorLabel(pickedColor) } : {}),
          ...(size ? { size } : {}),
        },
        addedAt: Date.now(),
      }),
    );
    showCartToast(
      size && isShoe
        ? `1 × ${product.name} (EU ${size}) added to cart`
        : size
          ? `1 × ${product.name} (${size}) added to cart`
          : `1 × ${product.name} added to cart`,
    );
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 3200);
    setOpen(false);
  };

  const onQuick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!hasPicker) return addToBag(null, color || colors[0]?.key || '');
    setColor(colors[0]?.key || '');
    setOpen((v) => !v);
  };

  const pickSize = (e: MouseEvent, s: string | number) => {
    e.preventDefault();
    e.stopPropagation();
    const k = key(s);
    if (soldout.has(k)) {
      setFlash(ui(`We'll notify you for size ${k}`, `${k} numara gelince haber veririz`));
      window.setTimeout(() => setFlash(null), 1600);
      return;
    }
    addToBag(k, color);
  };

  // The bar fills with the share already sold, so a nearly-full bar means few left.
  const stockPct = Math.max(8, Math.min(96, Math.round((product.sold / Math.max(product.stock + product.sold, 1)) * 100)));

  return (
    <article ref={ref} className="gpw-card">
      <div className="gpw-imgwrap">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          <Ph src={productImage(product)} alt={`${brandLabel(product.brand)} ${product.name}`} className="gpw-card-ph" />
        </Link>
        <div className="gpw-badges">
          {disc > 0 ? <span className="gpw-bd gpw-bd-red">{ui(`${disc}% off`, `%${disc} indirim`)}</span> : null}
          {product.isNew ? <span className="gpw-bd">{ui('New season', 'Yeni sezon')}</span> : null}
          {product.sold >= 50 && !disc ? <span className="gpw-bd">{ui('Best seller', 'Çok satan')}</span> : null}
        </div>
        <button
          type="button"
          className={`gpw-fav${faved ? ' on' : ''}`}
          aria-pressed={faved}
          aria-label={faved ? ui(`Remove ${product.name} from favourites`, 'Favorilerden çıkar') : ui(`Favourite ${product.name}`, 'Favorilere ekle')}
          onClick={toggleFav}
        >
          <Heart size={18} fill={faved ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          className={`gpw-quick${added ? ' done' : ''}`}
          aria-expanded={hasPicker ? open : undefined}
          onClick={onQuick}
        >
          {added ? <Check size={16} /> : <ShoppingBag size={16} />}
          {added ? ui('Added to cart', 'Sepete eklendi') : hasPicker ? ui('Choose size', 'Numara seç') : ui('Add to cart', 'Sepete ekle')}
        </button>
        {open ? (
          <div className="gpw-qa" role="dialog" aria-label={ui(`Quick add ${product.name}`, 'Hızlı ekle')} onClick={(e) => e.stopPropagation()}>
            <div className="gpw-qa-h">
              {isShoe ? ui('Choose your size', 'Numaranı seç') : ui('Choose your size', 'Bedenini seç')}
              <button type="button" aria-label={ui('Close', 'Kapat')} onClick={() => setOpen(false)}>
                <X size={15} />
              </button>
            </div>
            {colors.length > 1 ? (
              <div className="gpw-qa-colours">
                {colors.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    className={color === c.key ? 'on' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setColor(c.key);
                    }}
                  >
                    <i style={{ background: colorHex(c.key) }} />
                    {colorLabel(c.key)}
                  </button>
                ))}
              </div>
            ) : null}
            {sizes.length ? (
              <div className="gpw-qa-sizes">
                {sizes.map((s) => (
                  <button key={key(s)} type="button" className={soldout.has(key(s)) ? 'oos' : undefined} onClick={(e) => pickSize(e, s)}>
                    {key(s)}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                className="gps-btn gps-btn-dark gps-btn-sm"
                style={{ width: '100%' }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  addToBag(null, color);
                }}
              >
                {ui('Add to cart', 'Sepete ekle')}
              </button>
            )}
            {flash ? <p className="gpw-qa-flash">{flash}</p> : null}
          </div>
        ) : null}
      </div>
      <div className="gpw-cb">
        <Link href={href} className="gpw-nm">
          <b>{brandLabel(product.brand)}</b> {product.name}
        </Link>
        <span className="gpw-rate">
          {product.reviews > 0 ? (
            <>
              <Stars value={product.rating} />
              <b>{product.rating.toFixed(1)}</b>({product.reviews})
            </>
          ) : (
            ui('No reviews yet', 'Henüz yorum yok')
          )}
        </span>
        <span className="gpw-pr">
          {product.old && product.old > product.price ? <s>{formatTry(product.old)}</s> : null}
          <strong className={disc ? 'red' : undefined}>{formatTry(product.price)}</strong>
        </span>
        {showStock && product.stock > 0 && product.stock <= 40 ? (
          <span className="gpw-stock">
            <span className="bar">
              <i style={{ width: `${stockPct}%` }} />
            </span>
            <small>
              {ui(`Only ${product.stock} left`, `Son ${product.stock} ürün`)}
            </small>
          </span>
        ) : null}
        <span className="gpw-ship">
          {product.price >= FREE_SHIP ? <span className="free">{ui('Free shipping', 'Kargo bedava')}</span> : null}
          <span className="fast">
            <Truck size={13} />
            {ui('Ships in 2–4 days', '2–4 günde kargoda')}
          </span>
        </span>
      </div>
    </article>
  );
}
