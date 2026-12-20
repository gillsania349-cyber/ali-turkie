'use client';

import Ways from '@/components/site/Ways';
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { addToRetailCart, fetchRetailCart } from '@/store/slices/retailCartSlice';
import { useAuth } from '@/contexts/AuthContext';
import { readImageIndices, resolveVariationImageIndices } from '@/lib/retail/variation-images';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useUi } from '@/components/i18n/UiText';
import { useLocale } from '@/contexts/LocaleContext';
import { loadFavs, saveFavs, subscribeFavs } from '@/lib/retail/favs';
import SizeFinderModal from '@/components/retail/SizeFinderModal';

interface ProductDetailsProps {
  product: {
    id: string;
    name: string;
    description?: string;
    shortDescription?: string;
    infoSections?: Array<{ title: string; items: string[] }>;
    retailPrice: number;
    salePrice: number | null;
    salePercentage?: number;
    sku: string;
    /** Average stars and number of buyer reviews. */
    rating?: number;
    reviewCount?: number;
    /** Pieces sold, from orders that were not cancelled. */
    totalSold?: number;
    /** How buyers said it fits, from reviews that answered. */
    fit?: { small: number; true: number; large: number };
    brand: {
      id: string;
      brandName: string;
      displayName: string;
      logoUrl?: string;
      description?: string;
      followersCount?: number;
      rating?: number;
    };
    images?: Array<{
      id: string;
      url: string;
      isPrimary: boolean;
    }>;
    variations?: Array<{
      id: string;
      variation_type: string;
      name: string;
      value?: string;
      is_available: boolean;
      display_order: number;
      /** 0-based indices into `images`; gallery shows these when selected. */
      image_indices?: number[] | null;
      image_index?: number | null;
    }>;
    inventory?: Array<{
      id: string;
      combination_key: string;
      stock_quantity: number;
    }>;
  };
  /**
   * Notifies the parent which product images the current selection links to,
   * so the gallery can narrow to them. null = show every image.
   */
  onVariationImageIndicesChange?: (indices: number[] | null) => void;
}

export default function ProductDetails({ product, onVariationImageIndicesChange }: ProductDetailsProps) {
  const ui = useUi();
  const [quantity, setQuantity] = useState(1);
  const [selectedVariations, setSelectedVariations] = useState<Record<string, string>>({});
  const [addingToCart, setAddingToCart] = useState(false);
  const [successMessage, setSuccessMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [sizeFinderOpen, setSizeFinderOpen] = useState(false);
  const [faved, setFaved] = useState(false);
  const router = useRouter();
  const { locale } = useLocale();

  useEffect(() => {
    const sync = () => setFaved(loadFavs().includes(product.id));
    sync();
    return subscribeFavs(sync);
  }, [product.id]);
  
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { loading: cartLoading } = useAppSelector((state) => state.retailCart);

  // Process variations - split combined types like "color_size" into separate selectors
  const { displayGroups, combinedTypeMap, buildCombinationKey } = useMemo(() => {
    type VariationItem = { id: string; name: string; value?: string; is_available: boolean; display_order: number; image_indices?: number[] | null };
    const groups: Record<string, VariationItem[]> = {};
    const typeMap: Record<string, string> = {}; // displayType -> originalType

    if (product.variations && product.variations.length > 0) {
      product.variations.forEach(variation => {
        const type = variation.variation_type;

        // Check if this is a combined type (contains underscore and has "color" part)
        if (type.includes('_') && type.toLowerCase().includes('color')) {
          const typeParts = type.split('_');

          // Register all parts as mapping to the original combined type
          typeParts.forEach(tp => {
            typeMap[tp] = type;
          });

          // Parse the name (e.g., "Navy Blue - 40") into parts matching the type parts order
          const nameParts = variation.name.split(' - ');
          if (nameParts.length >= typeParts.length) {
            typeParts.forEach((tp, idx) => {
              // Last part gets all remaining segments (handles names with " - " in them)
              const partName = idx < typeParts.length - 1
                ? nameParts[idx].trim()
                : nameParts.slice(idx).join(' - ').trim();

              if (!groups[tp]) groups[tp] = [];

              const existing = groups[tp].find(v => v.name === partName);
              if (!existing) {
                groups[tp].push({
                  id: `${variation.id}_${tp}`,
                  name: partName,
                  // For the "color" part, carry over the hex value
                  value: tp.toLowerCase() === 'color' ? variation.value : partName,
                  is_available: variation.is_available,
                  display_order: groups[tp].length,
                  // A combined "color_size" row links its images to the colour
                  // half — the size half of "Navy Blue - 40" has no photos of
                  // its own, so only the colour part inherits the link.
                  image_indices: tp.toLowerCase().includes('color')
                    ? readImageIndices(variation)
                    : null,
                });
              } else {
                // If ANY combination is available, mark this option available
                if (variation.is_available && !existing.is_available) {
                  existing.is_available = true;
                }
                // First combination that carries photos wins the link.
                if (!existing.image_indices && tp.toLowerCase().includes('color')) {
                  existing.image_indices = readImageIndices(variation);
                }
              }
            });
          } else {
            // Can't split properly, show as-is
            if (!groups[type]) groups[type] = [];
            groups[type].push({ ...variation, image_indices: readImageIndices(variation) });
          }
        } else {
          // Normal single type
          if (!groups[type]) groups[type] = [];
          groups[type].push({ ...variation, image_indices: readImageIndices(variation) });
        }
      });
    }

    // Build combination key from selections, reconstructing combined types
    const buildKey = (selections: Record<string, string>): string | undefined => {
      const parts: string[] = [];
      const handledTypes = new Set<string>();

      // Handle combined types: reconstruct "color_size:Navy Blue - 40" format
      const processedOriginals = new Set<string>();
      Object.entries(typeMap).forEach(([displayType, originalType]) => {
        if (processedOriginals.has(originalType)) return;
        processedOriginals.add(originalType);

        const typeParts = originalType.split('_');
        const allSelected = typeParts.every(tp => selections[tp]);
        if (allSelected) {
          const combinedName = typeParts.map(tp => selections[tp]).join(' - ');
          parts.push(`${originalType}:${combinedName}`);
          typeParts.forEach(tp => handledTypes.add(tp));
        }
      });

      // Handle regular types
      Object.entries(selections)
        .filter(([type]) => !handledTypes.has(type))
        .sort(([a], [b]) => a.localeCompare(b, 'en'))
        .forEach(([type, name]) => {
          parts.push(`${type}:${name}`);
        });

      return parts.length > 0 ? parts.join('|') : undefined;
    };

    return { displayGroups: groups, combinedTypeMap: typeMap, buildCombinationKey: buildKey };
  }, [product.variations]);

  // Auto-select first variation of each type on mount
  useEffect(() => {
    const defaultSelections: Record<string, string> = {};
    Object.entries(displayGroups).forEach(([type, variations]) => {
      const sortedVariations = [...variations].sort((a, b) => a.display_order - b.display_order);
      if (sortedVariations.length > 0) {
        defaultSelections[type] = sortedVariations[0].name;
      }
    });
    if (Object.keys(defaultSelections).length > 0) {
      setSelectedVariations(defaultSelections);
    }
  }, [product.id]);

  // Tell the parent which photos the current selection links to, so the
  // gallery can follow the colour the shopper picked.
  useEffect(() => {
    if (!onVariationImageIndicesChange) return;
    onVariationImageIndicesChange(
      resolveVariationImageIndices(displayGroups, selectedVariations),
    );
  }, [displayGroups, selectedVariations, onVariationImageIndicesChange]);

  const displayPrice = product.salePrice || product.retailPrice;
  const hasDiscount = product.salePrice && product.salePrice < product.retailPrice;

  // Handler for adding to cart
  const handleAddToCart = async (): Promise<boolean> => {
    setAddingToCart(true);
    
    try {
      // Build combination key from selected variations (handles combined types like color_size)
      const combinationKey = buildCombinationKey(selectedVariations);

      await dispatch(
        addToRetailCart({
          productId: product.id,
          quantity,
          combinationKey,
          unitPrice: displayPrice,
          productName: product.name,
          productImage: product.images && product.images.length > 0 ? product.images[0].url : undefined,
          brandName: product.brand.displayName,
          variationSelections: selectedVariations,
        })
      ).unwrap();

      // If logged in, refetch cart
      if (user) {
        await dispatch(fetchRetailCart());
      }

      // Show success message
      setSuccessMessage({ ok: true, text: ui('Added to your cart.', 'Sepetinize eklendi.') });
      setTimeout(() => setSuccessMessage(null), 3000);
      
      // Reset quantity
      setQuantity(1);
      return true;
    } catch (error) {
      console.error('Failed to add to cart:', error);
      setSuccessMessage({ ok: false, text: ui('Could not add to cart. Please try again.', 'Sepete eklenemedi. Lütfen tekrar deneyin.') });
      setTimeout(() => setSuccessMessage(null), 3000);
      return false;
    } finally {
      setAddingToCart(false);
    }
  };

  // Calculate total stock
  const totalStock = product.inventory && product.inventory.length > 0
    ? product.inventory.reduce((sum, inv) => sum + inv.stock_quantity, 0)
    : null;

  // Get available stock for selected variation combination
  const getSelectedVariationStock = () => {
    if (!product.inventory || product.inventory.length === 0) {
      return null;
    }
    
    const hasVariations = Object.keys(displayGroups).length > 0;
    
    // If no variations exist, return null (we'll show total stock only)
    if (!hasVariations) {
      return null;
    }
    
    // Check if all variations are selected
    const allVariationsSelected = Object.keys(displayGroups).every(type => selectedVariations[type]);
    
    if (!allVariationsSelected) {
      return null; // Show nothing until all variations selected
    }
    
    // Build combination key (handles combined types like color_size)
    const combinationKey = buildCombinationKey(selectedVariations);
    if (!combinationKey) return null;
    
    // Sum stock across all inventory rows matching this combination key
    // (multiple rows can exist from different wholesale order sources)
    const matchingItems = product.inventory.filter(inv => inv.combination_key === combinationKey);
    if (matchingItems.length === 0) return 0;
    return matchingItems.reduce((sum, inv) => sum + inv.stock_quantity, 0);
  };

  const selectedVariationStock = getSelectedVariationStock();

  // ---- Design helpers (retail HTML mock) ----
  const isColourType = (t: string) => /colou?r|renk/i.test(t);
  const isSizeType = (t: string) => /size|beden|numara/i.test(t);
  const orderedGroups = Object.entries(displayGroups).sort(([a], [b]) => {
    const rank = (t: string) => (isColourType(t) ? 0 : isSizeType(t) ? 1 : 2);
    return rank(a) - rank(b);
  });
  const sizeGroup = orderedGroups.find(([t]) => isSizeType(t));
  const numericSizes = Boolean(sizeGroup && sizeGroup[1].every((v) => /^\d+([.,]5)?$/.test(String(v.value || v.name).trim())));
  const hasInventory = Boolean(product.inventory && product.inventory.length);

  /** Stock if `type` were set to `name` (other picks unchanged); null when unknown. */
  const stockIf = (type: string, name: string): number | null => {
    if (!hasInventory) return null;
    const picks = { ...selectedVariations, [type]: name };
    if (!Object.keys(displayGroups).every((t) => picks[t])) return null;
    const key = buildCombinationKey(picks);
    if (!key) return null;
    return product.inventory!.filter((inv) => inv.combination_key === key).reduce((sum, inv) => sum + inv.stock_quantity, 0);
  };

  const lowSizes = sizeGroup ? sizeGroup[1].filter((v) => {
    const n = stockIf(sizeGroup[0], v.name);
    return n !== null && n > 0 && n <= 3;
  }).length : 0;
  const lowStockText =
    selectedVariationStock !== null && selectedVariationStock > 0 && selectedVariationStock <= 5
      ? ui(`Only ${selectedVariationStock} left in this option`, `Bu seçenekte son ${selectedVariationStock} ürün`)
      : lowSizes > 0
        ? ui('Few pairs left in some sizes', 'Bazı numaralarda az ürün kaldı')
        : totalStock !== null && totalStock > 0 && totalStock <= 5
          ? ui(`Only ${totalStock} left`, `Son ${totalStock} ürün`)
          : null;

  const soldOut = selectedVariationStock === 0 || (selectedVariationStock === null && totalStock === 0);
  const maxQty = selectedVariationStock ?? totalStock ?? 999;
  const price = (n: number) => `₺${n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  const brandInitials = product.brand.displayName.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  const dateFmt = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  const openReviews = () => {
    window.dispatchEvent(new Event('gp-open-reviews'));
  };

  const toggleFav = () => {
    const ids = loadFavs();
    saveFavs(ids.includes(product.id) ? ids.filter((x) => x !== product.id) : [...ids, product.id]);
  };

  const buyNow = async () => {
    const ok = await handleAddToCart();
    if (ok) router.push('/retail/checkout');
  };

  return (
    <div className="gp-pdp-info">
      {/* Seller */}
      <div className="pdp-seller-line">
        <span className="pdp-seller-ava" aria-hidden="true">
          {product.brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.brand.logoUrl} alt="" />
          ) : (
            brandInitials
          )}
        </span>
        <Link href={`/retail/brands/${product.brand.brandName}`}>{product.brand.displayName}</Link>
        {product.brand.rating ? <span>· ★{Number(product.brand.rating).toFixed(1)}</span> : null}
      </div>

      <h1 className="pdp-title">
        <TranslatedText text={product.name} />
      </h1>

      <div className="pdp-rate">
        {product.reviewCount ? (
          <>
            <b>★{(product.rating || 0).toFixed(1)}</b>
            <span>
              {product.reviewCount} {ui(product.reviewCount === 1 ? 'review' : 'reviews', 'değerlendirme')}
            </span>
            <button type="button" onClick={openReviews}>
              {ui('Read reviews', 'Yorumları oku')} ↓
            </button>
          </>
        ) : (
          <span>{ui('No reviews yet', 'Henüz değerlendirme yok')}</span>
        )}
        {product.totalSold ? <span>· {product.totalSold} {ui('sold', 'satıldı')}</span> : null}
      </div>

      <div className="pdp-price-row">
        <span className="pdp-price">
          {price(displayPrice)}
          {hasDiscount ? <s>{price(product.retailPrice)}</s> : null}
        </span>
        {hasDiscount && product.salePercentage ? <span className="pdp-disc">-{product.salePercentage}%</span> : null}
      </div>
      <p className="pdp-inst">
        {ui('or', 'veya')} <b>3 × {price(Math.round(displayPrice / 3))}</b> {ui('interest-free', 'faizsiz')}
      </p>

      {lowStockText ? <p className="pdp-low">{lowStockText}</p> : null}

      {orderedGroups.map(([type, variations]) => {
        const sorted = [...variations].sort((a, b) => a.display_order - b.display_order);
        const picked = selectedVariations[type];
        if (isColourType(type)) {
          return (
            <div className="pdp-opt-grp" key={type}>
              <div className="pdp-opt-ttl">
                {ui('Colour', 'Renk')}
                {picked ? (
                  <span>
                    <TranslatedText text={picked} />
                  </span>
                ) : null}
              </div>
              <div className="pdp-swatches">
                {sorted.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`pdp-swatch${picked === v.name ? ' on' : ''}${v.is_available ? '' : ' off'}`}
                    style={{ backgroundColor: v.value || '#CCCCCC' }}
                    title={v.name}
                    aria-label={v.name}
                    aria-pressed={picked === v.name}
                    disabled={!v.is_available}
                    onClick={() => setSelectedVariations((prev) => ({ ...prev, [type]: v.name }))}
                  />
                ))}
              </div>
            </div>
          );
        }
        const sizes = isSizeType(type);
        return (
          <div className="pdp-opt-grp" key={type}>
            {sizes && numericSizes ? (
              <div className="fitf">
                <span className="fitf-ico" aria-hidden="true">📏</span>
                <div>
                  <b>{ui('Not sure about your size?', 'Numaranızdan emin değil misiniz?')}</b>
                  <span>
                    {ui(
                      'Answer two quick questions and we recommend a size for every shoe.',
                      'İki kısa soruyu yanıtlayın, her ayakkabı için size uygun numarayı önerelim.',
                    )}
                  </span>
                </div>
                <button type="button" className="pdp-btn-dark" onClick={() => setSizeFinderOpen(true)}>
                  {ui('Find my size', 'Numaramı bul')}
                </button>
              </div>
            ) : null}
            <div className="pdp-opt-ttl">
              <span style={{ color: 'var(--ink)', fontSize: '12.5px', fontWeight: 700 }}>
                {sizes ? (numericSizes ? ui('Size (EU)', 'Numara (EU)') : ui('Size', 'Beden')) : <span className="capitalize">{type}</span>}
              </span>
              {sizes ? <span>{ui('Choose your size', 'Numaranızı seçin')}</span> : null}
            </div>
            <div className="pdp-sizes">
              {sorted.map((v) => {
                const n = stockIf(type, v.name);
                const out = !v.is_available || n === 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    className={`pdp-size${picked === v.name ? ' on' : ''}${out ? ' soldout' : ''}`}
                    disabled={out}
                    title={out ? ui('Sold out', 'Tükendi') : v.name}
                    aria-pressed={picked === v.name}
                    onClick={() => setSelectedVariations((prev) => ({ ...prev, [type]: v.name }))}
                  >
                    <TranslatedText text={String(v.value || v.name)} />
                  </button>
                );
              })}
            </div>
            {sizes && sorted.some((v) => !v.is_available || stockIf(type, v.name) === 0) ? (
              <p className="pdp-hint">{ui('Crossed-out sizes are sold out.', 'Üstü çizili numaralar tükendi.')}</p>
            ) : null}
            {sizes && numericSizes ? (
              <button type="button" className="pdp-link" onClick={() => setSizeFinderOpen(true)}>
                {ui('Shoe size guide', 'Ayakkabı numara rehberi')}
              </button>
            ) : null}
            {sizes ? <FitBar fit={product.fit} /> : null}
          </div>
        );
      })}

      <div className="pdp-opt-grp">
        <div className="pdp-opt-ttl">{ui('Quantity', 'Adet')}</div>
        <div className="pdp-qty">
          <button type="button" aria-label={ui('Decrease', 'Azalt')} disabled={quantity <= 1} onClick={() => setQuantity(Math.max(1, quantity - 1))}>
            −
          </button>
          <span>{quantity}</span>
          <button type="button" aria-label={ui('Increase', 'Artır')} disabled={quantity >= maxQty} onClick={() => setQuantity(Math.min(quantity + 1, maxQty))}>
            +
          </button>
        </div>
      </div>

      <div className="pdp-actions">
        <button type="button" className="pdp-addcart" onClick={() => void handleAddToCart()} disabled={addingToCart || cartLoading || soldOut}>
          {soldOut ? ui('Sold out', 'Tükendi') : addingToCart || cartLoading ? ui('Adding…', 'Ekleniyor…') : ui('Add to cart', 'Sepete ekle')}
        </button>
        <button type="button" className={`pdp-wishbtn${faved ? ' faved' : ''}`} onClick={toggleFav} aria-pressed={faved}>
          {faved ? '♥' : '♡'} {faved ? ui('Saved', 'Kaydedildi') : ui('Add to favourites', 'Favorilere ekle')}
        </button>
      </div>
      <button type="button" className="pdp-buynow" onClick={() => void buyNow()} disabled={addingToCart || cartLoading || soldOut}>
        {ui('Buy now', 'Hemen al')}
      </button>

      {successMessage ? <div className={`pdp-msg ${successMessage.ok ? 'ok' : 'err'}`}>{successMessage.text}</div> : null}

      <Ways world="p" price={price(displayPrice)} note={ui('New, single piece', 'Yeni, tek parça')} />

      <div className="pdp-delivery">
        <div>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
            <circle cx="7" cy="17.5" r="1.5" />
            <circle cx="17" cy="17.5" r="1.5" />
          </svg>
          <span>
            {ui('Order today — arrives', 'Bugün sipariş verin — teslimat')}{' '}
            <b>
              {dateFmt(2)} – {dateFmt(4)}
            </b>
            .{displayPrice >= 500 ? <> <b>{ui('Free shipping.', 'Ücretsiz kargo.')}</b></> : null}
          </span>
        </div>
        <div>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
          </svg>
          <span>
            <b>{ui('14-day free returns', '14 gün ücretsiz iade')}</b> — {ui('unworn, in the original box.', 'kullanılmamış, orijinal kutusunda.')}
          </span>
        </div>
        <div>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          <span>
            {ui('Sold and shipped by', 'Satıcı ve gönderici:')} <b>{product.brand.displayName}</b> · {ui('original product', 'orijinal ürün')}
          </span>
        </div>
      </div>

      <SizeFinderModal open={sizeFinderOpen} onClose={() => setSizeFinderOpen(false)} />
    </div>
  );
}

/**
 * "Fit · 82% say it fits true to size (113 buyers)", from buyers' reviews.
 * Only shown once at least three buyers have answered, so one or two answers
 * never read as a verdict.
 */
function FitBar({ fit }: { fit?: { small: number; true: number; large: number } }) {
  const ui = useUi();
  const total = fit ? fit.small + fit.true + fit.large : 0;
  if (!fit || total < 3) return null;
  const pct = (n: number) => Math.round((n / total) * 100);
  const [s, t, l] = [pct(fit.small), pct(fit.true), pct(fit.large)];
  const advice =
    t >= 60
      ? ui('Fits true to size — take your usual size.', 'Kalıbı tam — her zamanki numaranızı alın.')
      : fit.small > fit.large
        ? ui('Many buyers say it runs small — consider one size up.', 'Birçok alıcı küçük kalıp diyor — bir numara büyük düşünün.')
        : ui('Many buyers say it runs large — consider one size down.', 'Birçok alıcı büyük kalıp diyor — bir numara küçük düşünün.');
  return (
    <>
      <div className="fit-box">
        <p className="fit-ttl">
          {ui('Fit', 'Kalıp')} · {t}% {ui('say it fits true to size', 'kalıbının tam olduğunu söylüyor')} <span>({total} {ui('buyers', 'alıcı')})</span>
        </p>
        <div className="fit-bar" role="img" aria-label={`${ui('Runs small', 'Küçük')} ${s}%, ${ui('true to size', 'tam')} ${t}%, ${ui('runs large', 'büyük')} ${l}%`}>
          <i className="s" style={{ width: `${s}%` }} />
          <i className="o" style={{ width: `${t}%` }} />
          <i className="l" style={{ width: `${l}%` }} />
        </div>
        <div className="fit-lbl" aria-hidden="true">
          <span>{ui('Runs small', 'Küçük kalıp')} {s}%</span>
          <span>{ui('True to size', 'Tam kalıp')} {t}%</span>
          <span>{ui('Runs large', 'Büyük kalıp')} {l}%</span>
        </div>
      </div>
      <p className="pdp-fit">{advice}</p>
    </>
  );
}

