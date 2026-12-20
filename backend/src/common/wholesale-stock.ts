import { DbService } from '../db/db.service';
import { restorePackLines } from './pack-inventory';

/** What one order line took from a pack (saved on the order as `payload.stock`). */
export type StockReservation = {
  packId: string;
  fixed: boolean;
  pieces: Record<string, number>;
  packsSold: number;
  /** Set once the line's stock has been put back. */
  released?: boolean;
};

/** Statuses that end an order without delivering it: its stock goes back to the seller. */
export const STOCK_RETURN_STATUSES = ['cancelled', 'rejected'];

/**
 * Put a wholesale order's packages back into inventory, each line exactly once.
 * With `brandId`, only that seller's lines (a seller rejecting their part of a mixed order).
 * Orders placed before stock was recorded on them have nothing to give back.
 */
export async function releaseWholesaleOrderStock(db: DbService, orderId: string, brandId?: string) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const o = (await client.query(`SELECT id, payload FROM local_wholesale_orders WHERE id = $1 FOR UPDATE`, [orderId])).rows[0];
    const taken: StockReservation[] = Array.isArray(o?.payload?.stock) ? o.payload.stock : [];
    let changed = 0;
    for (const r of taken) {
      if (r.released) continue;
      const pack = (
        await client.query(
          `SELECT ps.id, ps.variants, p.wholesale_brand_id FROM wholesale_product_pack_sizes ps
             JOIN wholesale_products p ON p.id = ps.product_id WHERE ps.id = $1 FOR UPDATE OF ps`,
          [r.packId],
        )
      ).rows[0];
      if (brandId && pack && pack.wholesale_brand_id !== brandId) continue;
      if (pack && Array.isArray(pack.variants)) {
        await client.query(`UPDATE wholesale_product_pack_sizes SET variants = $2, updated_at = now() WHERE id = $1`, [
          pack.id,
          JSON.stringify(restorePackLines(r.fixed, pack.variants, r.pieces || {}, Number(r.packsSold) || 0)),
        ]);
      }
      // A deleted pack has nothing to restore, but the line still counts as handled.
      r.released = true;
      changed += 1;
    }
    if (changed) {
      await client.query(`UPDATE local_wholesale_orders SET payload = jsonb_set(payload, '{stock}', $2::jsonb) WHERE id = $1`, [
        o.id,
        JSON.stringify(taken),
      ]);
    }
    await client.query('COMMIT');
    return changed;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
