import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { DbService } from '../db/db.service';
import { PaytrBasketLine, PaytrCallback, PaytrClient } from './paytr.client';

/**
 * Payments for every part of the site, behind one interface.
 *
 * A feature that takes money (wholesale/retail orders, ad campaigns, social
 * orders, Learn credits…) registers a {@link PaymentScopeHandler} once, then
 * calls `start(scope, orderId, …)`. This service creates the transaction,
 * opens the PayTR iframe (or a demo payment when PayTR isn't configured),
 * receives PayTR's notification and calls the handler's `onPaid` / `onFailed`.
 * Seller shares (splits), payouts, refunds and seller bank details live here too.
 */

export type PaymentScope = 'wholesale' | 'retail' | 'social' | 'ad' | 'learn_credits' | 'swap';

export interface PayableOrder {
  amount: number;
  currency?: string;
  email: string;
  name: string;
  phone?: string;
  address?: string;
  basket: PaytrBasketLine[];
  /** Account/user who pays; stored on the transaction. */
  ownerId?: string | null;
  orderNumber?: string | null;
  alreadyPaid?: boolean;
}

export interface SellerShare {
  brandScope: 'wholesale' | 'retail' | 'social';
  brandId?: string | null;
  userId?: string | null;
  gross: number;
}

export interface PaymentTransaction {
  id: string;
  merchant_oid: string;
  scope: PaymentScope;
  order_id: string;
  account_id: string | null;
  amount: number;
  status: string;
  provider: 'paytr' | 'demo';
  refunded_amount: number;
  meta: Record<string, any>;
}

export interface PaymentScopeHandler {
  /** Loads what is being paid for. Throw if the actor may not pay it. */
  describe(orderId: string, actorId: string | null): Promise<PayableOrder>;
  onPaid(tx: PaymentTransaction): Promise<void>;
  onFailed?(tx: PaymentTransaction, reason: string): Promise<void>;
  onRefunded?(tx: PaymentTransaction, amount: number, full: boolean): Promise<void>;
  /** Seller shares of the payment, for payouts. Platform revenue (ads, credits) has none. */
  sellerShares?(tx: PaymentTransaction): Promise<SellerShare[]>;
  /** Checks that `userId` may request a refund for this order. */
  canRequestRefund?(orderId: string, userId: string): Promise<boolean>;
}

export interface CheckoutInput {
  buyer?: { name?: string; surname?: string; email?: string; gsmNumber?: string };
  shippingAddress?: { address?: string; city?: string; country?: string };
  meta?: Record<string, unknown>;
}

const num = (v: unknown, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Caller IP for PayTR's `user_ip` (behind a proxy, the first X-Forwarded-For hop). */
export function clientIp(req: any) {
  const fwd = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req?.ip || req?.socket?.remoteAddress || '';
}

@Injectable()
export class PaymentsService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('Payments');
  private readonly handlers = new Map<PaymentScope, PaymentScopeHandler>();
  private timer?: NodeJS.Timeout;

  constructor(
    private db: DbService,
    private paytr: PaytrClient,
    private config: ConfigService,
  ) {}

  async onModuleInit() {
    await this.db.query(`
      CREATE TABLE IF NOT EXISTS payment_transactions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        conversation_id text NOT NULL,
        merchant_oid text UNIQUE NOT NULL,
        order_scope text NOT NULL,
        order_id uuid,
        order_number text,
        account_id uuid,
        amount double precision NOT NULL,
        currency text NOT NULL DEFAULT 'TRY',
        status text NOT NULL DEFAULT 'pending',
        provider text NOT NULL DEFAULT 'paytr',
        provider_token text,
        payment_page_url text,
        provider_status text,
        provider_payment_type text,
        provider_total_amount double precision,
        failure_reason text,
        buyer jsonb DEFAULT '{}'::jsonb,
        shipping_address jsonb,
        billing_address jsonb,
        basket jsonb DEFAULT '[]'::jsonb,
        meta jsonb DEFAULT '{}'::jsonb,
        paid_at timestamptz,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      ALTER TABLE payment_transactions ADD COLUMN IF NOT EXISTS refunded_amount double precision NOT NULL DEFAULT 0;
      CREATE INDEX IF NOT EXISTS payment_transactions_order_idx ON payment_transactions (order_scope, order_id);
      CREATE TABLE IF NOT EXISTS payment_splits (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        transaction_id uuid NOT NULL,
        brand_scope text NOT NULL,
        brand_id uuid,
        user_id uuid,
        order_id uuid,
        order_item_id text,
        gross_amount double precision NOT NULL DEFAULT 0,
        commission_amount double precision NOT NULL DEFAULT 0,
        psp_fee_amount double precision NOT NULL DEFAULT 0,
        net_amount double precision NOT NULL DEFAULT 0,
        refunded_amount double precision NOT NULL DEFAULT 0,
        payout_status text NOT NULL DEFAULT 'pending',
        payout_eligible_at timestamptz,
        approved_at timestamptz,
        hold_reason text,
        provider_payment_tx_id text,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS payment_splits_brand_idx ON payment_splits (brand_scope, brand_id);
      CREATE TABLE IF NOT EXISTS payment_refund_requests (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id uuid NOT NULL,
        order_scope text NOT NULL,
        transaction_id uuid,
        requested_by uuid NOT NULL,
        reason text NOT NULL,
        description text,
        request_type text NOT NULL DEFAULT 'full',
        requested_amount double precision NOT NULL DEFAULT 0,
        status text NOT NULL DEFAULT 'open',
        decided_by uuid,
        decided_at timestamptz,
        decision_note text,
        refunded_amount double precision NOT NULL DEFAULT 0,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS payment_sub_merchants (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid NOT NULL,
        brand_scope text NOT NULL,
        brand_id uuid,
        sub_merchant_type text NOT NULL DEFAULT 'PERSONAL',
        status text NOT NULL DEFAULT 'draft',
        sub_merchant_key text,
        sub_merchant_external_id text,
        iban text NOT NULL,
        legal_company_title text,
        tax_office text,
        tax_number text,
        identity_number text,
        contact_name text NOT NULL,
        contact_surname text NOT NULL,
        email text NOT NULL,
        gsm_number text,
        address text NOT NULL,
        provider_payload jsonb DEFAULT '{}'::jsonb,
        rejection_reason text,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS payment_dispute_evidence (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        transaction_id uuid NOT NULL,
        order_id uuid,
        uploaded_by uuid,
        evidence_type text NOT NULL,
        file_url text NOT NULL,
        file_name text,
        notes text,
        created_at timestamptz DEFAULT now()
      );
    `);
    this.log.log(this.live ? `PayTR live (${this.paytr.testMode ? 'test mode' : 'production'})` : 'PayTR not configured — demo payments');
    this.timer = setInterval(() => void this.runAutoRelease().catch(() => undefined), 60 * 60 * 1000);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  register(scope: PaymentScope, handler: PaymentScopeHandler) {
    this.handlers.set(scope, handler);
  }

  /** True when payments go through PayTR; false means demo (test card) payments. */
  get live() {
    return this.paytr.configured;
  }

  private handler(scope: string) {
    const h = this.handlers.get(scope as PaymentScope);
    if (!h) throw new BadRequestException(`Payments are not available for "${scope}".`);
    return h;
  }

  private get commissionRate() {
    return num(this.config.get('PLATFORM_COMMISSION_RATE'), 0.1);
  }
  private get pspFeeRate() {
    return num(this.config.get('PAYTR_FEE_RATE'), 0);
  }
  private get holdDays() {
    return num(this.config.get('PAYOUT_HOLD_DAYS'), 14);
  }

  private static newOid() {
    // PayTR: merchant_oid must be alphanumeric, max 64 chars.
    return `GP${Date.now().toString(36)}${randomBytes(5).toString('hex')}`.toUpperCase();
  }

  /* ---------------- Starting a payment ---------------- */

  async start(scope: PaymentScope, orderId: string, actorId: string | null, ip: string, input: CheckoutInput = {}) {
    const order = await this.handler(scope).describe(orderId, actorId);
    if (order.alreadyPaid) throw new BadRequestException('This order is already paid.');
    const amount = round2(order.amount);
    if (!(amount > 0)) throw new BadRequestException('Nothing to pay for this order.');

    const buyerName = [input.buyer?.name, input.buyer?.surname].filter(Boolean).join(' ').trim() || order.name;
    const email = (input.buyer?.email || order.email || '').trim().toLowerCase();
    if (!email) throw new BadRequestException('An email address is needed for payment.');
    const phone = input.buyer?.gsmNumber || order.phone || '';
    const address =
      [input.shippingAddress?.address, input.shippingAddress?.city, input.shippingAddress?.country].filter(Boolean).join(', ') ||
      order.address ||
      '';

    const merchantOid = PaymentsService.newOid();
    const provider = this.live ? 'paytr' : 'demo';
    const tx = (
      await this.db.query(
        `INSERT INTO payment_transactions (conversation_id, merchant_oid, order_scope, order_id, account_id, order_number, amount, currency, provider, buyer, meta)
         VALUES ($1,$1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb) RETURNING *`,
        [
          merchantOid,
          scope,
          orderId,
          order.ownerId ?? actorId,
          order.orderNumber ?? null,
          amount,
          order.currency || 'TRY',
          provider,
          JSON.stringify({ name: buyerName, email, phone, address }),
          JSON.stringify(input.meta || {}),
        ],
      )
    ).rows[0];

    const base = { transactionId: tx.id, conversationId: merchantOid, checkoutFormContent: '' };
    if (!this.live) {
      return { ...base, token: '', paymentPageUrl: '', tokenExpireTime: 0, demo: true as const };
    }

    // Scale the basket so its total matches the amount exactly (discounts, shipping).
    const basketTotal = order.basket.reduce((s, l) => s + l.price * l.quantity, 0);
    const basket =
      order.basket.length && Math.abs(basketTotal - amount) < 0.01
        ? order.basket
        : [{ name: order.orderNumber ? `Sipariş ${order.orderNumber}` : 'Sipariş', price: amount, quantity: 1 }];

    try {
      const { token, paymentPageUrl } = await this.paytr.createIframeToken({
        merchantOid,
        userIp: this.paytr.resolveUserIp(ip),
        email,
        amount,
        basket,
        userName: buyerName,
        userAddress: address,
        userPhone: phone,
        currency: order.currency || 'TRY',
        maxInstallment: num(this.config.get('PAYTR_MAX_INSTALLMENT'), 0),
      });
      await this.db.query(`UPDATE payment_transactions SET provider_token = $2, payment_page_url = $3, updated_at = now() WHERE id = $1`, [tx.id, token, paymentPageUrl]);
      return { ...base, token, paymentPageUrl, tokenExpireTime: 30 * 60, demo: false as const };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'PayTR error';
      await this.db.query(`UPDATE payment_transactions SET status = 'failed', failure_reason = $2, updated_at = now() WHERE id = $1`, [
        tx.id,
        reason,
      ]);
      throw new BadRequestException(`Payment could not be started: ${reason}`);
    }
  }

  /** Demo mode only: the test card was accepted, so treat the transaction as paid. */
  async confirmDemo(transactionId: string) {
    if (this.live) throw new ForbiddenException('Demo payments are disabled while PayTR is configured.');
    const tx = await this.txById(transactionId);
    await this.markPaid(tx, tx.amount, 'demo');
    return this.txById(transactionId);
  }

  /** Demo mode for the wholesale/retail checkout pages, which only know the order id. */
  async confirmDemoForOrder(scope: PaymentScope, orderId: string) {
    if (this.live) throw new ForbiddenException('Demo payments are disabled while PayTR is configured.');
    let tx = (
      await this.db.query(
        `SELECT * FROM payment_transactions WHERE order_scope = $1 AND order_id::text = $2 ORDER BY created_at DESC LIMIT 1`,
        [scope, orderId],
      )
    ).rows[0];
    if (!tx || tx.status === 'failed') {
      const started = await this.start(scope, orderId, null, '');
      tx = await this.txById(started.transactionId);
    }
    await this.markPaid(tx, num(tx.amount), 'demo');
    return { id: orderId, orderNumber: tx.order_number, paymentStatus: 'paid', transactionId: tx.id };
  }

  /* ---------------- PayTR notification ---------------- */

  /** Returns the text PayTR expects ("OK") once the notification is handled. */
  async handleCallback(body: PaytrCallback) {
    if (!this.paytr.verifyCallback(body)) {
      this.log.warn(`Callback with a bad hash for ${body?.merchant_oid}`);
      throw new BadRequestException('PAYTR notification failed: bad hash');
    }
    const tx = (await this.db.query(`SELECT * FROM payment_transactions WHERE merchant_oid = $1`, [body.merchant_oid])).rows[0];
    // Unknown order: answer OK so PayTR stops retrying, but log it.
    if (!tx) {
      this.log.warn(`Callback for unknown merchant_oid ${body.merchant_oid}`);
      return 'OK';
    }
    if (body.payment_type) {
      await this.db.query(`UPDATE payment_transactions SET provider_payment_type = $2 WHERE id = $1`, [tx.id, body.payment_type]);
    }
    if (body.status === 'success') {
      await this.markPaid(tx, num(body.total_amount) / 100, 'paytr');
    } else {
      await this.markFailed(tx, `${body.failed_reason_code || ''} ${body.failed_reason_msg || ''}`.trim() || 'Payment failed');
    }
    return 'OK';
  }

  private async markPaid(tx: any, paidAmount: number, by: string) {
    // Only the first notification wins (PayTR may send it more than once).
    const updated = await this.db.query(
      `UPDATE payment_transactions SET status = 'paid', provider_total_amount = $2, paid_at = now(), updated_at = now()
       WHERE id = $1 AND status IN ('pending', 'failed') RETURNING *`,
      [tx.id, paidAmount],
    );
    const row = updated.rows[0];
    if (!row) return;
    this.log.log(`Paid ${row.merchant_oid} (${row.order_scope} ${row.order_id}) ${paidAmount} TRY via ${by}`);
    const handler = this.handler(row.order_scope);
    await handler.onPaid(this.mapTx(row));
    if (handler.sellerShares) await this.createSplits(this.mapTx(row), await handler.sellerShares(this.mapTx(row)));
  }

  private async markFailed(tx: any, reason: string) {
    const updated = await this.db.query(
      `UPDATE payment_transactions SET status = 'failed', failure_reason = $2, updated_at = now()
       WHERE id = $1 AND status = 'pending' RETURNING *`,
      [tx.id, reason.slice(0, 500)],
    );
    const row = updated.rows[0];
    if (!row) return;
    await this.handler(row.order_scope).onFailed?.(this.mapTx(row), reason);
  }

  async status(transactionIdOrOid: string) {
    const row = (
      await this.db.query(
        `SELECT id, merchant_oid, order_scope, order_id, order_number, amount, status, failure_reason, paid_at
         FROM payment_transactions WHERE id::text = $1 OR merchant_oid = $1`,
        [transactionIdOrOid],
      )
    ).rows[0];
    if (!row) throw new NotFoundException('Payment not found');
    return {
      transactionId: row.id,
      merchantOid: row.merchant_oid,
      scope: row.order_scope,
      orderId: row.order_id,
      orderNumber: row.order_number,
      amount: num(row.amount),
      status: row.status,
      failureReason: row.failure_reason,
      paidAt: row.paid_at,
    };
  }

  private async txById(id: string) {
    const row = (await this.db.query(`SELECT * FROM payment_transactions WHERE id::text = $1`, [id])).rows[0];
    if (!row) throw new NotFoundException('Payment not found');
    return this.mapTx(row);
  }

  private mapTx(row: any): PaymentTransaction {
    return {
      id: row.id,
      merchant_oid: row.merchant_oid,
      scope: row.order_scope,
      order_id: row.order_id,
      account_id: row.account_id,
      amount: num(row.amount),
      status: row.status,
      provider: row.provider,
      refunded_amount: num(row.refunded_amount),
      meta: row.meta || {},
    };
  }

  /* ---------------- Seller shares & payouts ---------------- */

  private async createSplits(tx: PaymentTransaction, shares: SellerShare[]) {
    const eligible = new Date(Date.now() + this.holdDays * 86400_000).toISOString();
    for (const s of shares) {
      if (!(s.gross > 0)) continue;
      const commission = round2(s.gross * this.commissionRate);
      const psp = round2(s.gross * this.pspFeeRate);
      await this.db.query(
        `INSERT INTO payment_splits (transaction_id, brand_scope, brand_id, user_id, order_id, gross_amount, commission_amount,
                                     psp_fee_amount, net_amount, payout_eligible_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [tx.id, s.brandScope, s.brandId ?? null, s.userId ?? null, tx.order_id, round2(s.gross), commission, psp, round2(s.gross - commission - psp), eligible],
      );
    }
  }

  /** Brand ids the account owns (wholesale + retail). */
  private async ownedBrands(accountId: string) {
    const rows = await this.db.query(
      `SELECT 'wholesale' AS scope, b.id::text AS id FROM wholesale_brands b
         WHERE b.user_id::text = $1 OR b.user_id IN (SELECT u.id FROM users u JOIN local_accounts a ON lower(a.email) = lower(u.email) WHERE a.id::text = $1)
       UNION ALL
       SELECT 'retail', b.id::text FROM retail_brands b
         WHERE b.user_id::text = $1 OR b.user_id IN (SELECT u.id FROM users u JOIN local_accounts a ON lower(a.email) = lower(u.email) WHERE a.id::text = $1)`,
      [accountId],
    );
    return rows.rows as { scope: string; id: string }[];
  }

  private summarize(rows: any[]) {
    const sum = (status: string) => round2(rows.filter((r) => r.payout_status === status).reduce((s, r) => s + num(r.net_amount), 0));
    return {
      pending: sum('pending'),
      approvable: sum('approvable'),
      approved: sum('approved'),
      onHold: sum('on_hold'),
      refunded: round2(rows.reduce((s, r) => s + num(r.refunded_amount), 0)),
      currency: 'TRY',
    };
  }

  private async sellerSplitRows(accountId: string, f: { brandId?: string; status?: string; from?: string; to?: string }) {
    const brands = (await this.ownedBrands(accountId)).map((b) => b.id).filter((id) => !f.brandId || id === f.brandId);
    if (!brands.length) return [];
    const params: unknown[] = [brands];
    let where = `brand_id::text = ANY($1::text[])`;
    if (f.status) {
      params.push(f.status);
      where += ` AND payout_status = $${params.length}`;
    }
    if (f.from) {
      params.push(f.from);
      where += ` AND created_at >= $${params.length}::date`;
    }
    if (f.to) {
      params.push(f.to);
      where += ` AND created_at < ($${params.length}::date + 1)`;
    }
    return (await this.db.query(`SELECT * FROM payment_splits WHERE ${where} ORDER BY created_at DESC LIMIT 500`, params)).rows;
  }

  async sellerPayouts(accountId: string, f: { brandId?: string; status?: string; from?: string; to?: string }) {
    const rows = await this.sellerSplitRows(accountId, f);
    const all = f.status ? await this.sellerSplitRows(accountId, { brandId: f.brandId }) : rows;
    return {
      summary: this.summarize(all),
      items: rows.map((r) => ({
        id: r.id,
        orderId: r.order_id,
        orderItemId: r.order_item_id,
        gross: num(r.gross_amount),
        commission: num(r.commission_amount),
        pspFee: num(r.psp_fee_amount),
        net: num(r.net_amount),
        refunded: num(r.refunded_amount),
        status: r.payout_status,
        holdReason: r.hold_reason,
        eligibleAt: r.payout_eligible_at,
        approvedAt: r.approved_at,
        createdAt: r.created_at,
      })),
    };
  }

  async sellerBalance(accountId: string, brandId?: string) {
    return this.summarize(await this.sellerSplitRows(accountId, { brandId }));
  }

  async adminPayouts(f: { status?: string; brandScope?: string; from?: string; to?: string }) {
    const params: unknown[] = [];
    const where: string[] = [];
    if (f.status) where.push(`s.payout_status = $${params.push(f.status)}`);
    if (f.brandScope) where.push(`s.brand_scope = $${params.push(f.brandScope)}`);
    if (f.from) where.push(`s.created_at >= $${params.push(f.from)}::date`);
    if (f.to) where.push(`s.created_at < ($${params.push(f.to)}::date + 1)`);
    const rows = await this.db.query(
      `SELECT s.*, t.order_number, coalesce(wb.display_name, wb.brand_name, rb.display_name, rb.brand_name) AS brand_name
       FROM payment_splits s
       JOIN payment_transactions t ON t.id = s.transaction_id
       LEFT JOIN wholesale_brands wb ON s.brand_scope = 'wholesale' AND wb.id = s.brand_id
       LEFT JOIN retail_brands rb ON s.brand_scope = 'retail' AND rb.id = s.brand_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY s.created_at DESC LIMIT 1000`,
      params,
    );
    return rows.rows.map((r) => ({
      ...r,
      gross_amount: num(r.gross_amount),
      commission_amount: num(r.commission_amount),
      psp_fee_amount: num(r.psp_fee_amount),
      net_amount: num(r.net_amount),
      refunded_amount: num(r.refunded_amount),
    }));
  }

  private async split(id: string) {
    const row = (await this.db.query(`SELECT * FROM payment_splits WHERE id::text = $1`, [id])).rows[0];
    if (!row) throw new NotFoundException('Payout not found');
    return row;
  }

  async holdSplit(id: string, reason: string) {
    const s = await this.split(id);
    if (['approved', 'refunded', 'cancelled'].includes(s.payout_status)) throw new BadRequestException('This payout can no longer be held.');
    await this.db.query(`UPDATE payment_splits SET payout_status = 'on_hold', hold_reason = $2 WHERE id = $1`, [s.id, reason || 'admin_hold']);
    return { id: s.id, payout_status: 'on_hold' };
  }

  async releaseSplit(id: string) {
    const s = await this.split(id);
    if (s.payout_status !== 'on_hold') throw new BadRequestException('This payout is not on hold.');
    const ready = !s.payout_eligible_at || new Date(s.payout_eligible_at) <= new Date();
    const status = ready ? 'approvable' : 'pending';
    await this.db.query(`UPDATE payment_splits SET payout_status = $2, hold_reason = NULL WHERE id = $1`, [s.id, status]);
    return { id: s.id, payout_status: status };
  }

  /**
   * Releases a seller's share. With PayTR marketplace enabled the money is sent
   * to the seller's approved IBAN through PayTR; otherwise it is marked as
   * released and paid out manually by bank transfer.
   */
  async approveSplit(id: string) {
    const s = await this.split(id);
    if (!['pending', 'approvable'].includes(s.payout_status)) throw new BadRequestException('This payout cannot be released.');
    let transferId: string | null = null;
    if (this.paytr.marketplaceEnabled) {
      const tx = (await this.db.query(`SELECT * FROM payment_transactions WHERE id = $1`, [s.transaction_id])).rows[0];
      const seller = (
        await this.db.query(
          `SELECT * FROM payment_sub_merchants WHERE brand_scope = $1 AND brand_id = $2 AND status = 'active' ORDER BY updated_at DESC LIMIT 1`,
          [`${s.brand_scope}_brand`, s.brand_id],
        )
      ).rows[0];
      if (!seller) throw new BadRequestException('The seller has no approved bank account (IBAN) yet.');
      if (tx.provider === 'paytr') {
        transferId = `TR${Date.now().toString(36)}${randomBytes(3).toString('hex')}`.toUpperCase();
        try {
          await this.paytr.transferToSeller({
            merchantOid: tx.merchant_oid,
            transferId,
            sellerAmount: num(s.net_amount) - num(s.refunded_amount),
            orderTotal: num(tx.provider_total_amount ?? tx.amount),
            iban: seller.iban,
            accountName: seller.legal_company_title || `${seller.contact_name} ${seller.contact_surname}`,
          });
        } catch (err) {
          throw new BadRequestException(err instanceof Error ? err.message : 'Transfer failed');
        }
      }
    }
    await this.db.query(
      `UPDATE payment_splits SET payout_status = 'approved', approved_at = now(), provider_payment_tx_id = $2 WHERE id = $1`,
      [s.id, transferId],
    );
    return { id: s.id, payout_status: 'approved', transferId, manual: !transferId };
  }

  /** Moves payouts past the holding period to "ready"; optionally releases them (PAYOUT_AUTO_APPROVE=1). */
  async runAutoRelease() {
    const promoted = await this.db.query(
      `UPDATE payment_splits SET payout_status = 'approvable'
       WHERE payout_status = 'pending' AND payout_eligible_at <= now() RETURNING id`,
    );
    let approved = 0;
    let skipped = 0;
    if (this.config.get('PAYOUT_AUTO_APPROVE') === '1') {
      const ready = await this.db.query(`SELECT id FROM payment_splits WHERE payout_status = 'approvable' LIMIT 200`);
      for (const r of ready.rows) {
        try {
          await this.approveSplit(r.id);
          approved++;
        } catch {
          skipped++;
        }
      }
    }
    return { promoted: promoted.rowCount || 0, approved, skipped };
  }

  /* ---------------- Refunds ---------------- */

  private async paidTxForOrder(scope: string, orderId: string) {
    return (
      await this.db.query(
        `SELECT * FROM payment_transactions
         WHERE order_scope = $1 AND order_id::text = $2 AND status IN ('paid', 'partially_refunded')
         ORDER BY paid_at DESC NULLS LAST LIMIT 1`,
        [scope, orderId],
      )
    ).rows[0];
  }

  /**
   * Refunds money on a paid transaction: through PayTR for real payments,
   * bookkeeping only for demo ones. Seller shares shrink proportionally.
   */
  async refund(transactionId: string, amount: number | undefined, reason: string) {
    const tx = (await this.db.query(`SELECT * FROM payment_transactions WHERE id::text = $1`, [transactionId])).rows[0];
    if (!tx) throw new NotFoundException('Payment not found');
    if (!['paid', 'partially_refunded'].includes(tx.status)) throw new BadRequestException('Only paid payments can be refunded.');
    const paid = num(tx.provider_total_amount ?? tx.amount);
    const left = round2(paid - num(tx.refunded_amount));
    const value = round2(amount == null ? left : amount);
    if (!(value > 0) || value > left + 0.001) throw new BadRequestException(`Refund must be between 0 and ${left} TRY.`);

    if (tx.provider === 'paytr') {
      try {
        await this.paytr.refund(tx.merchant_oid, value, `${reason}`.replace(/[^A-Za-z0-9]/g, '').slice(0, 30) || undefined);
      } catch (err) {
        throw new BadRequestException(err instanceof Error ? err.message : 'Refund failed');
      }
    }
    const totalRefunded = round2(num(tx.refunded_amount) + value);
    const full = totalRefunded >= paid - 0.001;
    const updated = (
      await this.db.query(
        `UPDATE payment_transactions SET refunded_amount = $2, status = $3, updated_at = now() WHERE id = $1 RETURNING *`,
        [tx.id, totalRefunded, full ? 'refunded' : 'partially_refunded'],
      )
    ).rows[0];

    const share = paid > 0 ? value / paid : 0;
    await this.db.query(
      `UPDATE payment_splits
       SET refunded_amount = round((refunded_amount + gross_amount * $2)::numeric, 2),
           payout_status = CASE WHEN $3 AND payout_status <> 'approved' THEN 'refunded' ELSE payout_status END
       WHERE transaction_id = $1`,
      [tx.id, share, full],
    );
    await this.handler(tx.order_scope).onRefunded?.(this.mapTx(updated), value, full);
    this.log.log(`Refunded ${value} TRY on ${tx.merchant_oid} (${reason})`);
    return { transactionId: tx.id, refunded: value, totalRefunded, status: updated.status };
  }

  /** For features that refund part of a payment by order (e.g. one social order out of a checkout). */
  async refundOrder(scope: PaymentScope, orderId: string, amount: number | undefined, reason: string) {
    const tx = await this.paidTxForOrder(scope, orderId);
    if (!tx) return null;
    return this.refund(tx.id, amount, reason);
  }

  async createRefundRequest(userId: string, body: any) {
    const scope = String(body?.orderScope || '');
    const orderId = String(body?.orderId || '');
    const handler = this.handler(scope);
    if (handler.canRequestRefund && !(await handler.canRequestRefund(orderId, userId))) {
      throw new ForbiddenException('This is not your order.');
    }
    const tx = await this.paidTxForOrder(scope, orderId);
    if (!tx) throw new BadRequestException('There is no paid payment for this order.');
    const left = round2(num(tx.provider_total_amount ?? tx.amount) - num(tx.refunded_amount));
    const requested = round2(Math.min(left, num(body?.requestedAmount, left)));
    if (!(requested > 0)) throw new BadRequestException('Nothing left to refund on this order.');
    const open = await this.db.query(
      `SELECT 1 FROM payment_refund_requests WHERE order_scope = $1 AND order_id::text = $2 AND status IN ('open', 'processing')`,
      [scope, orderId],
    );
    if (open.rows.length) throw new BadRequestException('A refund request for this order is already open.');
    const row = await this.db.query(
      `INSERT INTO payment_refund_requests (order_id, order_scope, transaction_id, requested_by, reason, description, request_type, requested_amount)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [orderId, scope, tx.id, userId, String(body?.reason || 'other'), body?.description || null, String(body?.requestType || 'full'), requested],
    );
    return this.mapRequest(row.rows[0]);
  }

  async myRefundRequests(userId: string) {
    const rows = await this.db.query(`SELECT * FROM payment_refund_requests WHERE requested_by = $1 ORDER BY created_at DESC`, [userId]);
    return rows.rows.map((r) => this.mapRequest(r));
  }

  async adminRefundRequests() {
    const rows = await this.db.query(
      `SELECT r.*, t.order_number FROM payment_refund_requests r
       LEFT JOIN payment_transactions t ON t.id = r.transaction_id
       ORDER BY (r.status = 'open') DESC, r.created_at DESC LIMIT 500`,
    );
    return rows.rows.map((r) => this.mapRequest(r));
  }

  async decideRefund(id: string, decision: 'approved' | 'rejected', note: string | undefined, adminId: string) {
    const req = (await this.db.query(`SELECT * FROM payment_refund_requests WHERE id::text = $1`, [id])).rows[0];
    if (!req) throw new NotFoundException('Refund request not found');
    if (req.status !== 'open') throw new BadRequestException('This request was already decided.');
    if (decision === 'rejected') {
      await this.db.query(
        `UPDATE payment_refund_requests SET status = 'rejected', decided_by = $2, decided_at = now(), decision_note = $3 WHERE id = $1`,
        [req.id, adminId, note || null],
      );
      return { id: req.id, status: 'rejected' };
    }
    await this.db.query(`UPDATE payment_refund_requests SET status = 'processing', decided_by = $2, decided_at = now() WHERE id = $1`, [
      req.id,
      adminId,
    ]);
    try {
      const result = await this.refund(req.transaction_id, num(req.requested_amount), `refund_${req.reason}`);
      await this.db.query(
        `UPDATE payment_refund_requests SET status = 'completed', refunded_amount = $2, decision_note = $3 WHERE id = $1`,
        [req.id, result.refunded, note || null],
      );
      return { id: req.id, status: 'completed', refunded: result.refunded };
    } catch (err) {
      await this.db.query(`UPDATE payment_refund_requests SET status = 'open', decision_note = $2 WHERE id = $1`, [
        req.id,
        err instanceof Error ? err.message : 'Refund failed',
      ]);
      throw err;
    }
  }

  async refundTransactionAdmin(transactionId: string, body: { splitIds?: string[]; amount?: number; reason?: string }) {
    let amount = body.amount != null ? num(body.amount) : undefined;
    if (body.splitIds?.length) {
      const rows = await this.db.query(
        `SELECT coalesce(sum(gross_amount - refunded_amount), 0) AS total FROM payment_splits WHERE transaction_id::text = $1 AND id::text = ANY($2::text[])`,
        [transactionId, body.splitIds],
      );
      amount = num(rows.rows[0]?.total);
    }
    return this.refund(transactionId, amount, body.reason || 'admin_refund');
  }

  async cancelTransactionAdmin(transactionId: string, reason: string) {
    return this.refund(transactionId, undefined, reason || 'admin_cancel');
  }

  async addEvidence(userId: string, body: any) {
    const items = Array.isArray(body?.evidence) ? body.evidence : [];
    if (!body?.transactionId || !items.length) throw new BadRequestException('Add at least one document.');
    for (const e of items) {
      if (!e?.fileUrl) continue;
      await this.db.query(
        `INSERT INTO payment_dispute_evidence (transaction_id, order_id, uploaded_by, evidence_type, file_url, file_name, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [String(body.transactionId), body.orderId || null, userId, String(e.evidenceType || 'other'), String(e.fileUrl), e.fileName || null, e.notes || null],
      );
    }
    return { ok: true };
  }

  async evidence(transactionId: string) {
    return (await this.db.query(`SELECT * FROM payment_dispute_evidence WHERE transaction_id::text = $1 ORDER BY created_at DESC`, [transactionId])).rows;
  }

  private mapRequest(r: any) {
    return { ...r, requested_amount: num(r.requested_amount), refunded_amount: num(r.refunded_amount) };
  }

  /* ---------------- Seller bank details (sub-merchants) ---------------- */

  private static cleanIban(iban: string) {
    return String(iban || '').replace(/\s+/g, '').toUpperCase();
  }

  async upsertSubMerchant(accountId: string, body: any) {
    const brandScope = String(body?.brandScope || '');
    if (!['wholesale_brand', 'retail_brand', 'social_user'].includes(brandScope)) throw new BadRequestException('Unknown store type.');
    const iban = PaymentsService.cleanIban(body?.iban);
    if (!/^TR\d{24}$/.test(iban)) throw new BadRequestException('Enter a valid Turkish IBAN (TR + 24 digits).');
    if (!body?.contactName || !body?.contactSurname || !body?.email) throw new BadRequestException('Name, surname and email are required.');
    const type = String(body?.subMerchantType || 'PERSONAL');
    if (type === 'PERSONAL' && !/^\d{11}$/.test(String(body?.identityNumber || ''))) {
      throw new BadRequestException('Enter your 11-digit TC identity number.');
    }
    if (type !== 'PERSONAL' && (!body?.taxNumber || !body?.legalCompanyTitle)) {
      throw new BadRequestException('Company title and tax number are required for companies.');
    }

    let brandId: string | null = body?.brandId || null;
    if (brandScope === 'social_user') brandId = brandId || accountId;
    else {
      const owned = await this.ownedBrands(accountId);
      const kind = brandScope === 'wholesale_brand' ? 'wholesale' : 'retail';
      const mine = owned.filter((b) => b.scope === kind);
      if (!mine.length) throw new BadRequestException('Create your store first.');
      if (brandId && !mine.some((b) => b.id === brandId)) throw new ForbiddenException('Not your store.');
      brandId = brandId || mine[0].id;
    }

    const values = [
      type,
      iban,
      body.legalCompanyTitle || null,
      body.taxOffice || null,
      body.taxNumber || null,
      body.identityNumber || null,
      body.contactName,
      body.contactSurname,
      body.email,
      body.gsmNumber || null,
      body.address || '',
    ];
    const existing = (
      await this.db.query(`SELECT id FROM payment_sub_merchants WHERE account_id = $1 AND brand_scope = $2 AND brand_id = $3`, [
        accountId,
        brandScope,
        brandId,
      ])
    ).rows[0];
    // Any change needs admin approval again before payouts go to the new account.
    const row = existing
      ? await this.db.query(
          `UPDATE payment_sub_merchants SET sub_merchant_type=$2, iban=$3, legal_company_title=$4, tax_office=$5, tax_number=$6,
             identity_number=$7, contact_name=$8, contact_surname=$9, email=$10, gsm_number=$11, address=$12,
             status='draft', rejection_reason=NULL, updated_at=now()
           WHERE id = $1 RETURNING id, status`,
          [existing.id, ...values],
        )
      : await this.db.query(
          `INSERT INTO payment_sub_merchants (account_id, brand_scope, brand_id, sub_merchant_type, iban, legal_company_title, tax_office,
             tax_number, identity_number, contact_name, contact_surname, email, gsm_number, address)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id, status`,
          [accountId, brandScope, brandId, ...values],
        );
    return row.rows[0];
  }

  async submitMySubMerchant(accountId: string) {
    const rows = await this.db.query(
      `UPDATE payment_sub_merchants SET status = 'submitted', updated_at = now()
       WHERE account_id = $1 AND status IN ('draft', 'rejected') RETURNING status, sub_merchant_key`,
      [accountId],
    );
    if (!rows.rows[0]) {
      const any = await this.db.query(`SELECT status, sub_merchant_key FROM payment_sub_merchants WHERE account_id = $1 LIMIT 1`, [accountId]);
      if (!any.rows[0]) throw new BadRequestException('Save your payout details first.');
      return { status: any.rows[0].status, subMerchantKey: any.rows[0].sub_merchant_key };
    }
    return { status: rows.rows[0].status, subMerchantKey: rows.rows[0].sub_merchant_key };
  }

  async mySubMerchants(accountId: string) {
    return (await this.db.query(`SELECT * FROM payment_sub_merchants WHERE account_id = $1 ORDER BY updated_at DESC`, [accountId])).rows;
  }

  /** Admin approves the seller's bank details; payouts can then go to that IBAN. */
  async adminActivateSubMerchant(id: string) {
    const rows = await this.db.query(
      `UPDATE payment_sub_merchants SET status = 'active', rejection_reason = NULL, updated_at = now()
       WHERE id::text = $1 RETURNING status, sub_merchant_key`,
      [id],
    );
    if (!rows.rows[0]) throw new NotFoundException('Payout details not found');
    return { status: rows.rows[0].status, subMerchantKey: rows.rows[0].sub_merchant_key };
  }

  async adminSubMerchantByBrand(brandScope: string, brandId: string) {
    return (
      (await this.db.query(`SELECT * FROM payment_sub_merchants WHERE brand_scope = $1 AND brand_id::text = $2 ORDER BY updated_at DESC LIMIT 1`, [
        brandScope,
        brandId,
      ])).rows[0] || null
    );
  }

  async adminSubMerchant(id: string) {
    const row = (await this.db.query(`SELECT * FROM payment_sub_merchants WHERE id::text = $1`, [id])).rows[0];
    if (!row) throw new NotFoundException('Payout details not found');
    return row;
  }
}
