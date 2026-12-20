import { ForbiddenException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { num } from '../common/images';
import { DbService } from '../db/db.service';
import { AdvertisingService } from '../advertising/advertising.service';
import { StoreService } from '../store/store.service';
import { PaymentScopeHandler, PaymentsService, PaymentTransaction, SellerShare } from './payments.service';

/**
 * Connects wholesale/retail orders and ad campaigns to {@link PaymentsService}.
 * Social orders and Learn credits register their own handlers in their services.
 */
@Injectable()
export class OrderPaymentScopes implements OnModuleInit {
  constructor(
    private payments: PaymentsService,
    private db: DbService,
    private store: StoreService,
    private ads: AdvertisingService,
  ) {}

  onModuleInit() {
    this.payments.register('wholesale', this.storeOrders('wholesale'));
    this.payments.register('retail', this.storeOrders('retail'));
    this.payments.register('ad', this.adCampaigns());
  }

  private storeOrders(kind: 'wholesale' | 'retail'): PaymentScopeHandler {
    const t =
      kind === 'wholesale'
        ? { orders: 'local_wholesale_orders', products: 'wholesale_products', brandKey: 'wholesale_brand_id' }
        : { orders: 'local_retail_orders', products: 'retail_products', brandKey: 'retail_brand_id' };

    const load = async (orderId: string) => {
      const row = (await this.db.query(`SELECT * FROM ${t.orders} WHERE id::text = $1`, [orderId])).rows[0];
      if (!row) throw new NotFoundException('Order not found');
      return row;
    };
    const lines = (row: any) =>
      (Array.isArray(row.payload?.items) ? row.payload.items : []).map((item: any) => {
        const quantity = Math.max(1, num(item.quantity, 1));
        const each = num(item.packPrice ?? item.pack_price) || num(item.unitPrice ?? item.unit_price);
        return {
          productId: String(item.productId || item.product_id || ''),
          name: String(item.productName || item.name || 'Ürün'),
          price: each,
          quantity,
        };
      });

    return {
      describe: async (orderId) => {
        const row = await load(orderId);
        const p = row.payload || {};
        const a = p.shippingAddress || {};
        return {
          amount: num(row.total_amount),
          email: row.customer_email || p.customerEmail || '',
          name: row.customer_name || p.customerName || '',
          phone: p.customerPhone || '',
          address: [a.addressLine1, a.addressLine2, a.city, a.country].filter(Boolean).join(', '),
          basket: lines(row).map((l: any) => ({ name: l.name, price: l.price, quantity: l.quantity })),
          ownerId: row.account_id,
          orderNumber: row.order_number,
          alreadyPaid: row.payment_status === 'paid',
        };
      },
      onPaid: (tx) => this.store.setPaymentStatus(kind, tx.order_id, 'paid', tx.provider),
      onFailed: (tx) => this.store.setPaymentStatus(kind, tx.order_id, 'failed', tx.provider),
      onRefunded: (tx, _amount, full) =>
        this.store.setPaymentStatus(kind, tx.order_id, full ? 'refunded' : 'partially_refunded', 'refund'),
      sellerShares: async (tx: PaymentTransaction) => {
        const items = lines(await load(tx.order_id)).filter((l: any) => l.productId);
        if (!items.length) return [];
        const brands = await this.db.query(
          `SELECT id::text AS id, ${t.brandKey}::text AS brand_id FROM ${t.products} WHERE id::text = ANY($1::text[])`,
          [items.map((l: any) => l.productId)],
        );
        const brandOf = new Map(brands.rows.map((r) => [r.id, r.brand_id]));
        const byBrand = new Map<string, number>();
        for (const l of items) {
          const brand = brandOf.get(l.productId);
          if (brand) byBrand.set(brand, (byBrand.get(brand) ?? 0) + l.price * l.quantity);
        }
        // Discounts (redeem codes) reduce every seller's share by the same factor.
        const listTotal = [...byBrand.values()].reduce((s, v) => s + v, 0);
        const factor = listTotal > 0 ? Math.min(1, tx.amount / listTotal) : 1;
        return [...byBrand].map(([brandId, gross]): SellerShare => ({ brandScope: kind, brandId, gross: gross * factor }));
      },
      canRequestRefund: async (orderId, userId) => String((await load(orderId)).account_id) === String(userId),
    };
  }

  private adCampaigns(): PaymentScopeHandler {
    return {
      describe: async (campaignId, actorId) => {
        const row = (await this.db.query(`SELECT * FROM ad_campaigns WHERE id::text = $1`, [campaignId])).rows[0];
        if (!row) throw new NotFoundException('Campaign not found');
        if (!actorId || row.account_id !== actorId) throw new ForbiddenException('Not your campaign');
        const account = (await this.db.query(`SELECT email, full_name FROM local_accounts WHERE id = $1`, [row.account_id])).rows[0];
        const name = `Reklam: ${row.product_name || row.brand_name || row.package_id}`;
        return {
          amount: num(row.price_try),
          email: account?.email || '',
          name: account?.full_name || account?.email || '',
          basket: [{ name, price: num(row.price_try), quantity: 1 }],
          ownerId: row.account_id,
          alreadyPaid: row.status !== 'pending_payment',
        };
      },
      onPaid: async (tx) => {
        await this.ads.payCampaign(String(tx.account_id), tx.order_id);
      },
    };
  }
}
