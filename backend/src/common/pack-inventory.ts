import { num } from './images';

/**
 * Wholesale pack inventory.
 *
 * Each pack line (colour × size) can carry `inventory` = loose pieces the seller has.
 * - Fixed pack: every package holds `fixedQuantity` pieces of each line, so the number of
 *   packages that can be sold is limited by the scarcest line. `stock` on every line is
 *   that package count (what buyers see as "packages left").
 * - Flexible pack: buyers choose the split, so `stock` is simply the pieces in inventory.
 *
 * Lines saved before inventory existed have no `inventory`; their `stock` is left as is.
 */
export type PackLine = {
  color?: string;
  size?: string;
  stock?: number;
  fixedQuantity?: number;
  inventory?: number | null;
  [key: string]: unknown;
};

const hasInventory = (v: PackLine) => v.inventory !== undefined && v.inventory !== null && String(v.inventory) !== '';

/** Packages a fixed mix can make from inventory, or null when some line has no inventory yet. */
export function packsFromInventory(lines: PackLine[]): number | null {
  const used = lines.filter((v) => num(v.fixedQuantity) > 0);
  if (!used.length || used.some((v) => !hasInventory(v))) return null;
  return Math.max(0, Math.min(...used.map((v) => Math.floor(num(v.inventory) / num(v.fixedQuantity)))));
}

/** Recompute each line's `stock` from its inventory. */
export function derivePackStock<T extends PackLine>(fixed: boolean, lines: T[]): T[] {
  if (fixed) {
    const packs = packsFromInventory(lines);
    if (packs === null) return lines;
    return lines.map((v) => ({ ...v, stock: num(v.fixedQuantity) > 0 ? packs : 0 }));
  }
  return lines.map((v) => (hasInventory(v) ? { ...v, stock: Math.max(0, Math.floor(num(v.inventory))) } : v));
}

/**
 * Is there enough left for this order? Fixed packs count packages (the scarcest line);
 * flexible packs count pieces per colour × size. Returns null when it fits, else a reason.
 */
export function shortageFor(fixed: boolean, lines: PackLine[], piecesByKey: Record<string, number>, packsSold: number): string | null {
  if (fixed) {
    const used = lines.filter((v) => num(v.fixedQuantity) > 0);
    if (!used.length) return null;
    const left = Math.min(...used.map((v) => num(v.stock)));
    return packsSold > left ? (left > 0 ? `Only ${left} package(s) left.` : 'This package is sold out.') : null;
  }
  for (const v of lines) {
    const want = num(piecesByKey[`color:${v.color}|size:${v.size}`]);
    if (want > 0 && want > num(v.stock)) {
      return num(v.stock) > 0 ? `Only ${num(v.stock)} piece(s) of ${v.color} · ${v.size} left.` : `${v.color} · ${v.size} is sold out.`;
    }
  }
  return null;
}

/** Put an order's pieces back (cancelled or rejected order): the exact reverse of deductPackLines. */
export function restorePackLines<T extends PackLine>(
  fixed: boolean,
  lines: T[],
  piecesByKey: Record<string, number>,
  packsSold: number,
): T[] {
  const next = lines.map((v) => {
    const pieces = Math.max(0, num(piecesByKey[`color:${v.color}|size:${v.size}`]));
    if (hasInventory(v)) return { ...v, inventory: num(v.inventory) + pieces };
    if (fixed) return num(v.fixedQuantity) > 0 ? { ...v, stock: num(v.stock) + packsSold } : v;
    return { ...v, stock: num(v.stock) + pieces };
  });
  return derivePackStock(fixed, next);
}

/**
 * Take sold pieces out of a pack's lines. `piecesByKey` is keyed `color:X|size:Y`.
 * `packsSold` is used for legacy fixed lines that have no inventory (stock counts packages).
 */
export function deductPackLines<T extends PackLine>(
  fixed: boolean,
  lines: T[],
  piecesByKey: Record<string, number>,
  packsSold: number,
): T[] {
  const next = lines.map((v) => {
    const pieces = Math.max(0, num(piecesByKey[`color:${v.color}|size:${v.size}`]));
    if (hasInventory(v)) return { ...v, inventory: Math.max(0, num(v.inventory) - pieces) };
    if (fixed) return num(v.fixedQuantity) > 0 ? { ...v, stock: Math.max(0, num(v.stock) - packsSold) } : v;
    return { ...v, stock: Math.max(0, num(v.stock) - pieces) };
  });
  return derivePackStock(fixed, next);
}
