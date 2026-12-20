'use client';

import { useSiteChrome } from '@/components/site/site-chrome';
import RetailCard from '@/components/site/RetailCard';
import '@/app/gp-world.css';
import Link from 'next/link';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useDispatch } from 'react-redux';
import {
  brandLabel,
  colorHex,
  colorLabel,
  formatTry,
  productImage,
  type DemoProduct,
} from '@/lib/retail/occasions';
import { addToGuestRetailCart } from '@/store/slices/retailCartSlice';
import type { AppDispatch } from '@/store/store';
import { showCartToast } from '@/lib/retail/cart-toast';
import { loadFavs, saveFavs, subscribeFavs } from '@/lib/retail/favs';

const FREE_SHIP = 500;
function sizeKey(s: string | number) {
  return String(s);
}

function ClassicProductCard({ product }: { product: DemoProduct }) {
  const dispatch = useDispatch<AppDispatch>();
  const productSlug = product.slug || product.id;
  const href = `/retail/products/${productSlug}`;
  const disc =
    product.old && product.old > product.price
      ? Math.round((1 - product.price / product.old) * 100)
      : 0;

  const colors = product.colors || [];
  const sizes = product.sizes || [];
  const soldout = new Set((product.soldout || []).map(sizeKey));
  const hasPicker = sizes.length > 0 || colors.length > 1;
  const isShoe = product.cat === 'ayakkabi' || typeof sizes[0] === 'number';

  const [faved, setFaved] = useState(false);
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState(colors[0]?.key || '');
  const [size, setSize] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const sync = () => setFaved(loadFavs().includes(product.id));
    sync();
    return subscribeFavs(sync);
  }, [product.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onDoc = (e: Event) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDoc);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDoc);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (addedTimer.current) clearTimeout(addedTimer.current);
    };
  }, []);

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

  const showFlash = (text: string) => {
    setFlash(text);
    window.setTimeout(() => setFlash(null), 1600);
  };

  const markAdded = () => {
    setAdded(true);
    if (addedTimer.current) clearTimeout(addedTimer.current);
    addedTimer.current = setTimeout(() => setAdded(false), 3200);
  };

  const toastLabel = (pickedSize: string | null) => {
    if (pickedSize && isShoe) return `1 × ${product.name} (EU ${pickedSize}) added to cart`;
    if (pickedSize) return `1 × ${product.name} (${pickedSize}) added to cart`;
    return `1 × ${product.name} added to cart`;
  };

  const addToBag = (pickedSize: string | null, pickedColor: string) => {
    const combo = [pickedColor, pickedSize].filter(Boolean).join('-') || undefined;
    dispatch(
      addToGuestRetailCart({
        productId: product.id,
        quantity: 1,
        combinationKey: combo,
        unitPrice: product.price,
        productName: product.name,
        productSlug,
        productImage: productImage(product),
        brandName: brandLabel(product.brand),
        variationSelections: {
          ...(pickedColor ? { colour: colorLabel(pickedColor) } : {}),
          ...(pickedSize ? { size: pickedSize } : {}),
        },
        addedAt: Date.now(),
      }),
    );
    showCartToast(toastLabel(pickedSize));
    markAdded();
    setOpen(false);
    setSize(null);
  };

  const openPicker = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    if (!hasPicker) {
      addToBag(null, color || colors[0]?.key || '');
      return;
    }
    setColor(colors[0]?.key || '');
    setSize(null);
    setOpen(true);
  };

  const onPickSize = (e: MouseEvent, s: string | number) => {
    e.preventDefault();
    e.stopPropagation();
    const key = sizeKey(s);
    if (soldout.has(key)) {
      showFlash(`We'll notify you for size ${key}`);
      return;
    }
    setSize(key);
    addToBag(key, color);
  };

  const onPickColor = (e: MouseEvent, key: string) => {
    e.preventDefault();
    e.stopPropagation();
    setColor(key);
  };

  return (
    <article ref={cardRef} className={`gp-pc${open ? ' qa-open' : ''}`}>
      <Link href={href} className="gp-pc-link" tabIndex={open ? -1 : undefined} aria-hidden={open || undefined}>
        <div className="gp-pc-img-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="gp-pc-img"
            src={productImage(product)}
            alt={`${brandLabel(product.brand)} ${product.name}`}
            loading="lazy"
          />
          <div className="gp-pc-tags">
            {disc > 0 ? <span className="gp-pc-tag">-{disc}%</span> : null}
            {product.isNew ? <span className="gp-pc-tag new">New</span> : null}
          </div>
          {product.stock <= 5 ? (
            <div className="gp-pc-low">{sizes.length ? 'Few left' : `Only ${product.stock} left`}</div>
          ) : null}
        </div>
        <div className="gp-pc-info">
          <div className="gp-pc-brand">{brandLabel(product.brand)}</div>
          <div className="gp-pc-name">{product.name}</div>
          {colors.length > 1 ? (
            <div className="gp-pc-swatches" title={`${colors.length} colours`}>
              {colors.map((c) => (
                <i key={c.key} style={{ background: colorHex(c.key) }} />
              ))}
              <em>{colors.length} colours</em>
            </div>
          ) : null}
          <div className="gp-pc-rate">
            {product.reviews > 0 ? (
              <>
                <b>★{product.rating.toFixed(1)}</b> ({product.reviews})
              </>
            ) : (
              <span>No reviews yet</span>
            )}
          </div>
        </div>
      </Link>

      <div className="gp-pc-bot">
        {/* The price opens the product too, so the whole card is clickable (except the + button). */}
        <Link href={href} className="gp-pc-price-wrap" tabIndex={-1} aria-hidden="true">
          <span className="gp-pc-price">
            <b className="now">{formatTry(product.price)}</b>
            {product.old ? <s>{formatTry(product.old)}</s> : null}
          </span>
          <div
            className={`gp-pc-ship${product.price >= FREE_SHIP ? '' : ' empty'}`}
            aria-hidden={product.price < FREE_SHIP}
          >
            {product.price >= FREE_SHIP ? 'Free shipping' : '\u00a0'}
          </div>
        </Link>
        <button
          type="button"
          className={`gp-pc-addbtn${open ? ' open' : ''}${added ? ' added' : ''}`}
          aria-label={
            added
              ? `${product.name} added to cart`
              : hasPicker
                ? `Choose size for ${product.name}`
                : `Add ${product.name} to bag`
          }
          aria-expanded={hasPicker ? open : undefined}
          onClick={openPicker}
        >
          {added ? (
            <svg viewBox="0 0 24 24" aria-hidden="true" className="gp-pc-check">
              <path d="M5 12.5 10 17.5 19 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            '+'
          )}
        </button>
      </div>

      <button
        type="button"
        className={`gp-pc-wish${faved ? ' faved' : ''}`}
        aria-label={faved ? `Remove ${product.name} from favourites` : `Favourite ${product.name}`}
        aria-pressed={faved}
        onClick={toggleFav}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.9 4.5 7.3 4.5c2 0 3.5 1.1 4.7 2.7 1.2-1.6 2.7-2.7 4.7-2.7 3.4 0 5.7 3.3 4.5 6.7-1.7 4.7-9.2 9.3-9.2 9.3z" />
        </svg>
      </button>

      {open ? (
        <div
          className="gp-qa"
          role="dialog"
          aria-label={`Quick add ${product.name}`}
          onClick={(e) => e.stopPropagation()}
        >
          <button type="button" className="gp-qa-close" aria-label="Close" onClick={() => setOpen(false)}>
            ×
          </button>
          <div className="gp-qa-title">{product.name}</div>

          {colors.length > 0 ? (
            <div className="gp-qa-block">
              <div className="gp-qa-label">Colour</div>
              <div className="gp-qa-colours">
                {colors.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    className={`gp-qa-colour${color === c.key ? ' on' : ''}`}
                    onClick={(e) => onPickColor(e, c.key)}
                  >
                    <i style={{ background: colorHex(c.key) }} />
                    {colorLabel(c.key)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {sizes.length > 0 ? (
            <div className="gp-qa-block">
              <div className="gp-qa-label">{isShoe ? 'Choose your shoe size' : 'Choose your size'}</div>
              <div className="gp-qa-sizes">
                {sizes.map((s) => {
                  const key = sizeKey(s);
                  const oos = soldout.has(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`gp-qa-size${oos ? ' oos' : ''}${size === key ? ' on' : ''}`}
                      onClick={(e) => onPickSize(e, s)}
                      aria-label={oos ? `Size ${key} sold out — get notified` : `Add size ${key}`}
                    >
                      <span>{key}</span>
                      {oos ? (
                        <svg className="gp-qa-bell" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            d="M12 22a2.2 2.2 0 0 0 2.1-1.6H9.9A2.2 2.2 0 0 0 12 22Zm7-5.2V11a7 7 0 1 0-14 0v5.8L3 19v1h18v-1l-2-2.2Z"
                            fill="currentColor"
                          />
                        </svg>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              {soldout.size > 0 ? (
                <p className="gp-qa-hint">
                  <svg className="gp-qa-bell" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M12 22a2.2 2.2 0 0 0 2.1-1.6H9.9A2.2 2.2 0 0 0 12 22Zm7-5.2V11a7 7 0 1 0-14 0v5.8L3 19v1h18v-1l-2-2.2Z"
                      fill="currentColor"
                    />
                  </svg>
                  = sold out, tap to get notified
                </p>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              className="gp-qa-add"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                addToBag(null, color);
              }}
            >
              Add to bag
            </button>
          )}
        </div>
      ) : null}

      {flash ? (
        <div className="gp-qa-flash" role="status">
          {flash}
        </div>
      ) : null}
    </article>
  );
}

/** Storefront pages show the v4.15 card; anything embedded in a panel keeps the classic one. */
export default function DemoProductCard({ product }: { product: DemoProduct }) {
  return useSiteChrome() ? (
    <div className="gp-site gp-site--scope" data-world="p">
      <div className="gpw gpw-cell">
        <RetailCard product={product} />
      </div>
    </div>
  ) : (
    <ClassicProductCard product={product} />
  );
}
