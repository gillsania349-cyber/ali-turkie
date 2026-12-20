import { resolveSocialAvatar } from '@/lib/social/avatar';
import type { SeedProduct } from '@/lib/social-media/server-loaders';

export type SocialCommerceViewMode = 'grid' | 'list';
export type SocialCommerceSortMode = 'ranked' | 'latest' | 'price_asc' | 'price_desc';

export interface SocialCommerceCardVM {
  id: string;
  slug?: string;
  title: string;
  description: string;
  primaryImageUrl: string | null;
  price: number;
  currency: string;
  condition: string;
  availableQuantity: number;
  brand?: string;
  sku?: string;
  category: string;
  subcategory?: string;
  subSubcategory?: string;
  isExchangeable: boolean;
  isShopItem: boolean;
  likesCount: number;
  viewsCount: number;
  commentsCount: number;
  isLiked: boolean;
  isSaved: boolean;
  seller: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
    followersCount: number;
  };
}

export type SocialCommerceListItemVM = SocialCommerceCardVM;

export type SocialRecommendationItemVM = SocialCommerceCardVM;

export interface SocialProductDetailDisplayVM {
  product: SocialCommerceCardVM;
  galleryImages: string[];
  shippingMethod?: string;
  shippingInfo?: string;
  shippingCost?: number;
  handlingTimeDays?: number;
  returnPolicy?: string;
  productDetails: Record<string, string | string[]>;
  additionalDetails: Array<{ key: string; value: string }>;
}

function cleanText(value?: string | null): string {
  return String(value ?? '').trim();
}

function pickPrimaryImage(product: SeedProduct): string | null {
  const fromGallery =
    product.images?.find((entry) => typeof entry === 'string' && entry.trim().length > 0) ?? '';
  if (fromGallery.trim()) return fromGallery.trim();
  const direct = cleanText(product.image);
  return direct || null;
}

function normalizeCondition(value?: string | null): string {
  const raw = cleanText(value);
  if (!raw) return 'Good';
  return raw
    .replace(/[_-]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1).toLowerCase())
    .join(' ');
}

function normalizeCurrency(value?: string | null): string {
  const code = cleanText(value).toUpperCase();
  // The platform operates in Turkish Lira; treat legacy USD rows as TRY.
  if (!code || code === 'USD') return 'TRY';
  return code;
}

function normalizeNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return parsed;
}

function normalizeDetailValue(
  value: unknown,
): string | string[] | null {
  if (Array.isArray(value)) {
    const values = value
      .map((entry) => cleanText(typeof entry === 'string' ? entry : String(entry ?? '')))
      .filter(Boolean);
    return values.length ? values : null;
  }
  if (typeof value === 'string') {
    const normalized = cleanText(value);
    return normalized || null;
  }
  if (value === null || value === undefined) return null;
  const normalized = cleanText(String(value));
  return normalized || null;
}

function normalizeProductDetails(
  input?: Record<string, unknown> | null,
): Record<string, string | string[]> {
  if (!input || typeof input !== 'object') return {};
  const normalized: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(input)) {
    const normalizedKey = cleanText(key);
    if (!normalizedKey) continue;
    const normalizedValue = normalizeDetailValue(value);
    if (!normalizedValue) continue;
    normalized[normalizedKey] = normalizedValue;
  }
  return normalized;
}

export function formatPrice(value: number, currency = 'TRY'): string {
  // Single-currency platform: always render Turkish Lira regardless of the
  // stored currency code (legacy rows may still say USD).
  const resolved = !currency || currency.toUpperCase() === 'USD' ? 'TRY' : currency;
  try {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: resolved,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `₺${value.toFixed(2)}`;
  }
}

export function toSocialCommerceCardVM(product: SeedProduct): SocialCommerceCardVM {
  const availableQuantityRaw =
    typeof product.availableQuantity === 'number'
      ? product.availableQuantity
      : typeof product.quantity === 'number'
        ? product.quantity
        : 0;

  return {
    id: product.id,
    slug: cleanText(product.slug) || undefined,
    title: cleanText(product.title) || 'Untitled product',
    description: cleanText(product.description) || 'No description provided.',
    primaryImageUrl: pickPrimaryImage(product),
    price: normalizeNumber(product.price, 0),
    currency: normalizeCurrency(product.currency),
    condition: normalizeCondition(product.condition),
    availableQuantity: Math.max(0, Math.floor(normalizeNumber(availableQuantityRaw, 0))),
    brand: cleanText(product.brand) || undefined,
    sku: cleanText(product.sku) || undefined,
    category: cleanText(product.category) || 'General',
    subcategory: cleanText(product.subcategory) || undefined,
    subSubcategory: cleanText(product.subSubcategory) || undefined,
    isExchangeable: Boolean(product.isExchangeable),
    isShopItem: Boolean(product.isShopItem),
    likesCount: Math.max(0, normalizeNumber(product.likes, 0)),
    viewsCount: Math.max(0, normalizeNumber(product.views, 0)),
    commentsCount: Math.max(0, normalizeNumber(product.comments, 0)),
    isLiked: Boolean(product.isLiked),
    isSaved: Boolean(product.isSaved),
    seller: {
      id: cleanText(product.user.id) || product.id,
      username: cleanText(product.user.username) || 'seller',
      displayName: cleanText(product.user.displayName) || cleanText(product.user.username) || 'Seller',
      avatarUrl: resolveSocialAvatar(product.user.avatar),
      followersCount: Math.max(0, normalizeNumber(product.user.followers, 0)),
    },
  };
}

export function toSocialCommerceListItemVM(product: SeedProduct): SocialCommerceListItemVM {
  return toSocialCommerceCardVM(product);
}

export function toSocialRecommendationItemVM(product: SeedProduct): SocialRecommendationItemVM {
  return toSocialCommerceCardVM(product);
}

export function toSocialProductDetailDisplayVM(product: SeedProduct): SocialProductDetailDisplayVM {
  const card = toSocialCommerceCardVM(product);
  const galleryImages = Array.from(
    new Set(
      [
        ...(Array.isArray(product.images) ? product.images : []),
        product.image,
      ]
        .map((entry) => cleanText(entry))
        .filter(Boolean),
    ),
  );

  return {
    product: card,
    galleryImages: galleryImages.length ? galleryImages : card.primaryImageUrl ? [card.primaryImageUrl] : [],
    shippingMethod: cleanText(product.shippingMethod) || undefined,
    shippingInfo: cleanText(product.shippingInfo) || undefined,
    shippingCost:
      typeof product.shippingCost === 'number' && Number.isFinite(product.shippingCost)
        ? product.shippingCost
        : undefined,
    handlingTimeDays:
      typeof product.handlingTimeDays === 'number' && Number.isFinite(product.handlingTimeDays)
        ? product.handlingTimeDays
        : undefined,
    returnPolicy: cleanText(product.returnPolicy) || undefined,
    productDetails: normalizeProductDetails(product.productDetails as Record<string, unknown> | null),
    additionalDetails:
      product.additionalDetails?.filter(
        (item) => cleanText(item.key).length > 0 && cleanText(item.value).length > 0,
      ) ?? [],
  };
}
