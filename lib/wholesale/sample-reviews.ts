const QUOTES = [
  'The pack matched the photos and the sizing was consistent.',
  'Good quality for the shop. We placed a second order.',
  'Arrived complete and the finish looks right on the shelf.',
  'Clear wholesale price and the pieces sold through quickly.',
  'Reliable carton. Customers asked for the same style again.',
];

export function sampleReviewStats(id: string | number) {
  const text = String(id || 'product');
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 33 + text.charCodeAt(index)) >>> 0;
  }
  const rating = Math.round((4 + (hash % 9) / 10) * 10) / 10;
  const reviewCount = 18 + (hash % 120);
  const quote = QUOTES[hash % QUOTES.length];
  return { rating, reviewCount, quote };
}

export function withSampleReviews<T extends { id?: string | number; rating?: number; reviewCount?: number; reviewQuote?: string }>(
  product: T,
): T & { rating: number; reviewCount: number; reviewQuote: string } {
  const sample = sampleReviewStats(product.id || product.reviewQuote || 'product');
  return {
    ...product,
    rating: product.rating && product.rating > 0 ? product.rating : sample.rating,
    reviewCount: product.reviewCount && product.reviewCount > 0 ? product.reviewCount : sample.reviewCount,
    reviewQuote: product.reviewQuote || sample.quote,
  };
}
