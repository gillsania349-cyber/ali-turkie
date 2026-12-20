export type WholesalePackMode = 'flex' | 'fixed';

export interface WholesaleTierRow {
  range: string;
  price: string;
  best?: boolean;
}

export interface WholesaleB2BMeta {
  mode: WholesalePackMode;
  moqLabel: string;
  priceUnit: string;
  tierRows?: WholesaleTierRow[];
}

export function inferWholesaleB2BMeta(product: Record<string, unknown>): WholesaleB2BMeta {
  const packs = (product.pack_sizes ?? product.packSizes ?? []) as Array<Record<string, unknown>>;
  const moqQty = Number(product.min_order_quantity ?? product.minOrderQuantity ?? 1) || 1;

  if (Array.isArray(packs) && packs.length > 0) {
    const tierRows: WholesaleTierRow[] = packs.slice(0, 4).map((pack, index) => {
      const qty = Number(pack.quantity ?? pack.pack_quantity ?? 1) || 1;
      const price = Number(pack.pack_price ?? pack.unit_price ?? product.wholesale_price ?? 0);
      return {
        range: `${qty} koli`,
        price: `₺${price.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`,
        best: index === 1,
      };
    });
    // Same rule as the seller form and the product page: a pack is "Fixed" only when its
    // quantities are fixed; otherwise the buyer mixes sizes/colours (Flexible).
    const anyFixed = packs.some((p) => Boolean(p.has_fixed_quantities ?? p.hasFixedQuantities));
    const mode: WholesalePackMode = anyFixed ? 'fixed' : 'flex';
    return {
      mode,
      moqLabel: `${moqQty} koli`,
      priceUnit: 'koli',
      tierRows,
    };
  }

  // Product lists don't carry pack details; the API sends a has_fixed_pack flag instead.
  const fixedFlag = product.has_fixed_pack ?? product.hasFixedPack;
  if (fixedFlag === true || fixedFlag === 'true' || fixedFlag === 't') {
    // Only the badge changes: list prices and MOQ are still per piece.
    return {
      mode: 'fixed',
      moqLabel: moqQty > 1 ? `${moqQty} adet` : '1 adet',
      priceUnit: 'adet',
    };
  }

  return {
    mode: 'flex',
    moqLabel: moqQty > 1 ? `${moqQty} adet` : '1 adet',
    priceUnit: 'adet',
  };
}
