import type { ProductCardProps } from '@/components/ProductCard';
import { inferWholesaleB2BMeta } from '@/lib/wholesale/b2b-card';
import { getWholesaleProductImageUrl } from '@/lib/wholesale/product-images';
import { sampleReviewStats } from '@/lib/wholesale/sample-reviews';

export function transformWholesaleProductForCard(product: any): ProductCardProps {
  const imageUrl = getWholesaleProductImageUrl(product) ?? '/placeholder-product.png';

  const price = product.wholesale_price || 0;
  const salePercentage = product.sale_percentage || 0;
  const finalPrice = salePercentage > 0 ? price * (1 - salePercentage / 100) : price;
  const originalPrice = salePercentage > 0 ? price : undefined;

  const brand =
    product.brand_name ||
    product.wholesale_brands?.display_name ||
    product.wholesale_brands?.brand_name ||
    'Unknown Brand';

  const b2b = inferWholesaleB2BMeta(product);
  const sample = sampleReviewStats(product.id || product.slug || product.name || 'product');

  return {
    id: product.id,
    slug: product.slug,
    name: product.name || 'Unnamed Product',
    brand,
    price: `₺${finalPrice.toFixed(2)}`,
    originalPrice: originalPrice ? `₺${originalPrice.toFixed(2)}` : undefined,
    image: imageUrl,
    rating: Number(product.rating) > 0 ? Number(product.rating) : sample.rating,
    reviewCount: Number(product.review_count) > 0 ? Number(product.review_count) : sample.reviewCount,
    reviewQuote: sample.quote,
    favoriteCount: product.favourites_count || 0,
    recentOrders: Number(product.recent_orders) || 0,
    wholesaleB2B: b2b,
  };
}
