/**
 * Wholesale pack inventory (mirrors backend/src/common/pack-inventory.ts).
 *
 * The seller enters `inventory` = loose pieces per colour × size.
 * - Fixed package: each package holds `fixedQuantity` pieces of every line, so the
 *   scarcest line decides how many packages can be sold; `stock` = that package count.
 * - Flexible package: buyers choose the split, so `stock` = pieces in inventory.
 */
export type InventoryLine = {
  fixedQuantity?: number;
  stock?: number;
  inventory?: number | null;
};

const hasInventory = (v: InventoryLine) => v.inventory !== undefined && v.inventory !== null;

/** Packages a fixed mix can make from inventory, or null when some line has no inventory yet. */
export function packsFromInventory(lines: InventoryLine[]): number | null {
  const used = lines.filter((v) => (v.fixedQuantity || 0) > 0);
  if (!used.length || used.some((v) => !hasInventory(v))) return null;
  return Math.max(0, Math.min(...used.map((v) => Math.floor((v.inventory || 0) / (v.fixedQuantity || 1)))));
}

/** Recompute every line's `stock` from its inventory. */
export function applyPackInventory<T extends { hasFixedQuantities?: boolean; variants: InventoryLine[] }>(pack: T): T {
  if (pack.hasFixedQuantities) {
    const packs = packsFromInventory(pack.variants);
    if (packs === null) return pack;
    return {
      ...pack,
      variants: pack.variants.map((v) => ({ ...v, stock: (v.fixedQuantity || 0) > 0 ? packs : 0 })),
    };
  }
  return {
    ...pack,
    variants: pack.variants.map((v) => (hasInventory(v) ? { ...v, stock: Math.max(0, v.inventory || 0) } : v)),
  };
}
