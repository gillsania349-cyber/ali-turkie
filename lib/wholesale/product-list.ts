/**
 * Wholesale highlight/list endpoints may return either a bare array or
 * `{ products, pagination }`. Normalize before storing in Redux or mapping in UI.
 */
export function normalizeWholesaleProductList(data: unknown): unknown[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.products)) {
      return record.products;
    }
    if (Array.isArray(record.data)) {
      return record.data;
    }
  }
  return [];
}
