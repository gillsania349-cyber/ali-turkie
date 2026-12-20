'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { toggleFavourite, selectFavouritedIds } from '@/store/slices/favouritesSlice';
import { addToCart } from '@/store/slices/cartSlice';
import { OPEN_CART_EVENT } from '@/components/wholesale/WholesaleCartDrawer';
import { useAuth } from '@/contexts/AuthContext';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { localizeUnits, useUi } from '@/components/i18n/UiText';
import { useLocale } from '@/contexts/LocaleContext';

import type { WholesalePackMode, WholesaleTierRow } from '@/lib/wholesale/b2b-card';
import { toggleWishlist, useWishlist } from '@/lib/wholesale/wishlist';
import { useSiteChrome } from '@/components/site/site-chrome';
import { Ph } from '@/components/site/world-home';
import { BadgeCheck, Boxes, Heart } from 'lucide-react';
import '@/app/gp-world.css';

export interface ProductCardProps {
  id: number | string;
  slug?: string;
  name: string;
  brand: string;
  price: string;
  originalPrice?: string;
  image: string;
  rating: number;
  reviewCount: number;
  reviewQuote?: string;
  statusBadge?: {
    text: string;
    type?: 'best-seller' | 'most-visited' | 'new' | 'sale';
  };
  promotionalText?: string;
  isVerified?: boolean;
  favoriteCount?: number;
  colorVariants?: number;
  basePath?: string;
  category?: string; // Optional category for filtering
  isFavourited?: boolean; // Optional override for favourited state
  /** Orders containing this product in the last 30 days (real data from the API). */
  recentOrders?: number;
  /** Show the recent-orders line (popular listings). */
  showRecentOrders?: boolean;
  wholesaleB2B?: {
    mode: WholesalePackMode;
    moqLabel: string;
    priceUnit: string;
    tierRows?: WholesaleTierRow[];
  };
}

export default function ProductCard({
  id,
  slug,
  name,
  brand,
  price,
  originalPrice,
  image,
  rating,
  reviewCount,
  reviewQuote,
  statusBadge,
  promotionalText,
  isVerified = false,
  favoriteCount,
  colorVariants,
  basePath = '/wholesale',
  isFavourited: isFavouritedProp,
  category,
  wholesaleB2B,
  recentOrders,
  showRecentOrders = false,
}: ProductCardProps) {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAuth();
  const ui = useUi();
  const { locale } = useLocale();
  const favouritedIds = useAppSelector(selectFavouritedIds);
  const wishlist = useWishlist();
  const [wishPop, setWishPop] = useState(false);
  const siteChrome = useSiteChrome();
  const [added, setAdded] = useState(false);

  // Use slug for product link (slug is required for proper routing)
  const productLink = slug || id;
  const productId = String(id);

  // Check if product is favourited (use prop if provided, otherwise check from store)
  const isFavorited = isFavouritedProp !== undefined
    ? isFavouritedProp
    : isAuthenticated
      ? favouritedIds.has(productId)
      : wishlist.some((item) => item.id === productId);

  const handleFavouriteClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Signed in: saved on the account. Guest: kept in the browser and moved to the account at sign-in.
    if (isAuthenticated) {
      dispatch(toggleFavourite(productId));
    } else {
      toggleWishlist({
        id: productId,
        slug: typeof slug === 'string' ? slug : undefined,
        name,
        brand,
        price,
        originalPrice,
        image,
        rating,
        reviewCount,
        wholesaleB2B,
      });
    }
    setWishPop(true);
    window.setTimeout(() => setWishPop(false), 420);
  }, [dispatch, productId, isAuthenticated, slug, name, brand, price, originalPrice, image, rating, reviewCount, wholesaleB2B]);

  // Calculate discount percentage
  const calculateDiscountPercentage = (): number | null => {
    if (!originalPrice) return null;
    const original = parseFloat(originalPrice.replace(/[^\d.]/g, ''));
    const current = parseFloat(price.replace(/[^\d.]/g, ''));
    if (original > current) {
      return Math.round(((original - current) / original) * 100);
    }
    return null;
  };

  const discountPercentage = calculateDiscountPercentage();
  const isWholesaleCard = basePath === '/wholesale';

  if (isWholesaleCard && wholesaleB2B) {
    const pill =
      wholesaleB2B.mode === 'fixed'
        ? ui('Fixed pack', 'Sabit koli')
        : ui('Flexible', 'Esnek');
    const addLabel = wholesaleB2B.mode === 'fixed' ? ui('Add pack', 'Koliyi ekle') : ui('Add to cart', 'Sepete ekle');

    // Storefront pages: the v4.15 series card (as on the landing page). Panels keep the card below.
    if (siteChrome) {
      const href = `${basePath}/products/${productLink}`;
      const best = wholesaleB2B.tierRows?.find((r) => r.best) || wholesaleB2B.tierRows?.[0];
      const tag = discountPercentage
        ? ui(`${discountPercentage}% off`, `%${discountPercentage} indirim`)
        : statusBadge?.text || null;
      const meta = [category, `MOQ: ${localizeUnits(wholesaleB2B.moqLabel, locale)}`].filter(Boolean).join(' · ');
      const add = () => {
        const numericPrice = parseFloat(price.replace(/[^\d.]/g, '')) || 0;
        dispatch(
          addToCart({
            productId,
            quantity: 1,
            unitPrice: numericPrice,
            packPrice: numericPrice,
            productName: name,
            productSlug: typeof slug === 'string' ? slug : undefined,
            productImage: image,
            brandName: brand,
            packQuantity: 1,
          }),
        );
        window.dispatchEvent(new Event(OPEN_CART_EVENT));
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1600);
      };
      return (
        <div className="gp-site gp-site--scope" data-world="t">
          <article className="gpw gpw-card" data-w="t">
            <div className="gpw-imgwrap">
              <Link href={href} tabIndex={-1} aria-hidden="true">
                <Ph src={image} alt={name} />
              </Link>
              <div className="gpw-badges">
                <span className="gpw-bd gpw-bd-t">{pill}</span>
                {tag ? <span className="gpw-bd">{tag}</span> : null}
              </div>
              <button
                type="button"
                className={`gpw-fav${isFavorited ? ' on' : ''}`}
                aria-pressed={isFavorited}
                aria-label={isFavorited ? ui('Remove from wishlist', 'Listeden çıkar') : ui('Add to wishlist', 'Listeye ekle')}
                onClick={handleFavouriteClick}
              >
                <Heart size={18} fill={isFavorited ? 'currentColor' : 'none'} />
              </button>
              <button type="button" className={`gpw-quick${added ? ' done' : ''}`} onClick={add}>
                <Boxes size={16} />
                {added ? ui('Added', 'Eklendi') : wholesaleB2B.mode === 'fixed' ? ui('Add series to cart', 'Seriyi sepete ekle') : addLabel}
              </button>
            </div>
            <div className="gpw-cb">
              {brand ? (
                <span className="gpw-sup">
                  <BadgeCheck size={14} />
                  {brand}
                </span>
              ) : null}
              <Link href={href} className="gpw-nm">
                <TranslatedText text={name} />
              </Link>
              <span className="gpw-meta">{meta}</span>
              <span className="gpw-pr">
                {discountPercentage && originalPrice ? <s>{originalPrice}</s> : null}
                <strong>{price}</strong>
                <small>/ {localizeUnits(wholesaleB2B.priceUnit, locale)}</small>
              </span>
              <span className="gpw-tier">
                {best ? `${localizeUnits(best.range, locale)}: ${best.price}` : ui('Invoiced sale', 'Faturalı satış')}
              </span>
              {showRecentOrders && recentOrders && recentOrders > 0 ? (
                <span className="gpw-meta">
                  {ui(`${recentOrders} orders in the last 30 days`, `Son 30 günde ${recentOrders} sipariş`)}
                </span>
              ) : null}
            </div>
          </article>
        </div>
      );
    }

    return (
      <article className={`ws-pc mode-${wholesaleB2B.mode}`}>
        <div className="ws-pc-img-wrap">
          <span
            className={`wholesale-mode-pill wholesale-mode-pill--${wholesaleB2B.mode === 'fixed' ? 'fixed' : 'flex'}`}
          >
            {pill}
          </span>
          <Link href={`${basePath}/products/${productLink}`}>
            <img src={image} alt={name} className="w-full h-full object-contain" />
          </Link>
          <button
            type="button"
            onClick={handleFavouriteClick}
            aria-label={isFavorited ? ui('Remove from wishlist', 'Listeden çıkar') : ui('Add to wishlist', 'Listeye ekle')}
            className={`ws-pc-wish${isFavorited ? ' is-on' : ''}${wishPop ? ' is-pop' : ''}`}
          >
            <svg viewBox="0 0 24 24" fill={isFavorited ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>
        </div>
        <div className="ws-pc-body">
          <Link href={`${basePath}/products/${productLink}`}>
            <div className="ws-pc-name">
              <TranslatedText text={name} />
            </div>
          </Link>
          <div className="ws-pc-rating" aria-label={`${rating} out of 5`}>
            {Array.from({ length: 5 }).map((_, index) => (
              <span key={index} className={index < Math.round(rating) ? 'on' : ''}>
                ★
              </span>
            ))}
            <small>{Number(rating || 0).toFixed(1)}</small>
            <small>({reviewCount})</small>
          </div>
          {reviewQuote ? <p className="ws-pc-review">{reviewQuote}</p> : null}
          {showRecentOrders && recentOrders && recentOrders > 0 ? (
            <p className="ws-pc-orders">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m3 17 6-6 4 4 8-8" />
                <path d="M15 7h6v6" />
              </svg>
              <b>
                {recentOrders.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US')}{' '}
                {locale === 'tr' ? 'sipariş' : recentOrders === 1 ? 'order' : 'orders'}
              </b>
              <span>{locale === 'tr' ? 'son 30 günde' : 'in the last 30 days'}</span>
            </p>
          ) : null}
          {wholesaleB2B.mode === 'fixed' && wholesaleB2B.tierRows?.length ? (
            <div className="ws-pc-tier-tbl">
              {wholesaleB2B.tierRows.map((row) => (
                <div
                  key={`${row.range}-${row.price}`}
                  className={`ws-pc-tier-row${row.best ? ' best' : ''}`}
                >
                  <span>{localizeUnits(row.range, locale)}</span>
                  <span>{row.price}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="ws-pc-price">
              {price} <small>/{localizeUnits(wholesaleB2B.priceUnit, locale)}</small>
            </div>
          )}
          <div className="ws-pc-moq">MOQ: {localizeUnits(wholesaleB2B.moqLabel, locale)}</div>
          <button
            type="button"
            className="ws-pc-add"
            onClick={() => {
              const numericPrice = parseFloat(price.replace(/[^\d.]/g, '')) || 0;
              dispatch(addToCart({
                productId,
                quantity: 1,
                unitPrice: numericPrice,
                packPrice: numericPrice,
                productName: name,
                productSlug: typeof slug === 'string' ? slug : undefined,
                productImage: image,
                brandName: brand,
                packQuantity: 1,
              }));
              window.dispatchEvent(new Event(OPEN_CART_EVENT));
            }}
          >
            {addLabel}
          </button>
          <Link href={`${basePath}/products/${productLink}`} className="ws-pc-more">
            {ui('More details', 'Daha fazla detay')}
          </Link>
        </div>
      </article>
    );
  }

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <svg key={i} className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" viewBox="0 0 24 24">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      );
    }

    if (hasHalfStar) {
      stars.push(
        <svg key="half" className="w-3.5 h-3.5 text-yellow-400" viewBox="0 0 24 24">
          <defs>
            <linearGradient id={`half-${id}`}>
              <stop offset="50%" stopColor="#FCD34D" />
              <stop offset="50%" stopColor="#FCD34D" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path fill={`url(#half-${id})`} d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="none" stroke="#FCD34D" strokeWidth="1" />
        </svg>
      );
    }

    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(
        <svg key={`empty-${i}`} className="w-3.5 h-3.5 text-gray-300 fill-gray-300" viewBox="0 0 24 24">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      );
    }

    return stars;
  };

  return (
    <div
      className={
        isWholesaleCard
          ? 'bg-[var(--ws-surf)] rounded border border-[var(--ws-bdr)] overflow-hidden hover:shadow-[0_8px_28px_rgba(24,16,34,.12)] transition-shadow duration-300 h-full flex flex-col'
          : 'bg-white rounded-xl overflow-hidden hover:shadow-lg transition-shadow duration-300 h-full flex flex-col'
      }
    >
      {/* Image Container - Bigger */}
      <div className="relative aspect-[3/4] bg-gray-100 overflow-hidden">
        <Link href={`${basePath}/products/${productLink}`}>
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover"
          />
        </Link>

        {/* Favorite Button */}
        <button
          onClick={handleFavouriteClick}
          className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md hover:bg-gray-50 transition-colors z-10"
        >
          <svg
            className={`w-4 h-4 ${isFavorited ? 'text-red-500 fill-red-500' : 'text-[#0F172A]'}`}
            fill={isFavorited ? 'currentColor' : 'none'}
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </button>

        {/* Status Badge */}
        {statusBadge && (
          <div className="absolute bottom-2 left-2">
            {statusBadge.type === 'sale' && discountPercentage !== null ? (
              <div className="bg-red-500 text-white text-xs font-semibold px-3 py-1.5 rounded-full inline-flex items-center">
                -{discountPercentage}%
              </div>
            ) : statusBadge.type === 'new' ? (
              <div className="bg-[#0F172A] text-white text-xs font-semibold px-2.5 py-1 rounded-md inline-flex items-center uppercase tracking-wide">
                {statusBadge.text}
              </div>
            ) : (
              <div className="bg-[#18181B] text-white text-xs font-semibold px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                {statusBadge.type === 'best-seller' && (
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                )}
                {statusBadge.text}
              </div>
            )}
          </div>
        )}

        {/* Color Variants Indicator */}
        {colorVariants && colorVariants > 1 && (
          <div className="absolute bottom-2 right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md">
            <span className="text-xs font-semibold text-[#0F172A]">{colorVariants}</span>
          </div>
        )}
      </div>

      {/* Product Info - Smaller Text */}
      <div className="p-3 flex-1 flex flex-col">
        {/* Brand */}
        <div className="flex items-center gap-1.5 mb-1">
          <Link href={`/brand/${brand.toLowerCase().replace(/\s+/g, '-')}`}>
            <span className="text-xs font-bold text-[#0F172A] hover:text-[#18181B] transition-colors">
              {brand.toUpperCase()}
            </span>
          </Link>
          {isVerified && (
            <svg className="w-3.5 h-3.5 text-[#18181B] fill-[#18181B]" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
            </svg>
          )}
        </div>

        {/* Product Title */}
        <Link href={`${basePath}/products/${productLink}`}>
          <h3 className="text-xs font-medium text-[#0F172A] mb-1.5 line-clamp-2 hover:text-[#18181B] transition-colors">
            <TranslatedText text={name} />
          </h3>
        </Link>

        {/* Rating and Reviews */}
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="flex items-center gap-0.5">
            {renderStars(rating)}
          </div>
          <span className="text-xs text-[#0F172A] font-medium">
            {rating.toFixed(1)}
          </span>
          <span className="text-xs text-[#64748B]">
            ({reviewCount.toLocaleString()})
          </span>
          {favoriteCount && (
            <>
              <span className="text-xs text-[#64748B]">•</span>
              <span className="text-xs text-[#64748B]">
                {favoriteCount >= 1000 ? `${(favoriteCount / 1000).toFixed(0)}k` : favoriteCount.toLocaleString()} favorited!
              </span>
            </>
          )}
        </div>

        {/* Promotional Text */}
        {promotionalText && (
          <div className="flex items-center gap-1 mb-1.5">
            <svg className="w-3 h-3 text-[#18181B]" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
            </svg>
            <span className="text-xs text-[#64748B]">
              <TranslatedText text={promotionalText} />
            </span>
          </div>
        )}

        {/* Price */}
        <div className="mt-auto">
          {originalPrice ? (
            <div className="flex flex-col">
              <span className="text-base font-bold text-[#0F172A]">{price}</span>
              <span className="text-xs text-[#64748B] line-through">{originalPrice}</span>
            </div>
          ) : (
            <span className="text-base font-bold text-[#0F172A]">{price}</span>
          )}
        </div>
      </div>
    </div>
  );
}
