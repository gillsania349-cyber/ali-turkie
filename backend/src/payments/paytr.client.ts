import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

/**
 * The only place that talks to PayTR. Everything PayTR-specific (URLs, field
 * names, hash formulas, kuruş amounts) lives here, so the rest of the app only
 * deals with "start a payment", "verify a notification", "refund" and
 * "transfer to a seller".
 *
 * Configure with these env vars (backend .env):
 *   PAYTR_MERCHANT_ID, PAYTR_MERCHANT_KEY, PAYTR_MERCHANT_SALT   — from the PayTR panel
 *   PAYTR_TEST_MODE=1            — 1 while testing, 0 when live
 *   FRONTEND_URL                 — e.g. https://gedikpasa.com (used for ok/fail return pages)
 *   PAYTR_MARKETPLACE_ENABLED=1  — only once PayTR has activated marketplace transfers
 *   PAYTR_DEV_USER_IP            — optional public IP to send while developing on localhost
 *
 * When the three merchant values are missing the app runs in demo mode.
 */

const API = 'https://www.paytr.com/odeme';

export interface PaytrBasketLine {
  name: string;
  price: number; // TRY, per unit
  quantity: number;
}

export interface PaytrTokenRequest {
  merchantOid: string;
  userIp: string;
  email: string;
  amount: number; // TRY
  basket: PaytrBasketLine[];
  userName: string;
  userAddress: string;
  userPhone: string;
  currency?: string;
  maxInstallment?: number;
}

export interface PaytrCallback {
  merchant_oid: string;
  status: 'success' | 'failed';
  total_amount: string;
  hash: string;
  failed_reason_code?: string;
  failed_reason_msg?: string;
  test_mode?: string;
  payment_type?: string;
  currency?: string;
  payment_amount?: string;
}

const CURRENCY: Record<string, string> = { TRY: 'TL', TL: 'TL', EUR: 'EUR', USD: 'USD', GBP: 'GBP' };

@Injectable()
export class PaytrClient {
  private readonly log = new Logger('PayTR');

  constructor(private config: ConfigService) {}

  private get merchantId() {
    return this.config.get<string>('PAYTR_MERCHANT_ID') || '';
  }
  private get merchantKey() {
    return this.config.get<string>('PAYTR_MERCHANT_KEY') || '';
  }
  private get merchantSalt() {
    return this.config.get<string>('PAYTR_MERCHANT_SALT') || '';
  }

  /** True when real PayTR credentials are present. */
  get configured() {
    return Boolean(this.merchantId && this.merchantKey && this.merchantSalt);
  }

  get testMode() {
    return (this.config.get<string>('PAYTR_TEST_MODE') ?? '1') !== '0';
  }

  get marketplaceEnabled() {
    return this.configured && this.config.get<string>('PAYTR_MARKETPLACE_ENABLED') === '1';
  }

  private get frontendUrl() {
    return (this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000').replace(/\/$/, '');
  }

  private sign(data: string) {
    return createHmac('sha256', this.merchantKey).update(data).digest('base64');
  }

  private static kurus(amount: number) {
    return Math.round(amount * 100);
  }

  /** PayTR rejects private/loopback IPs, so local development can send a fixed public one. */
  resolveUserIp(ip: string) {
    const clean = String(ip || '').replace(/^::ffff:/, '');
    const local = !clean || clean === '::1' || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(clean);
    return local ? this.config.get<string>('PAYTR_DEV_USER_IP') || clean || '127.0.0.1' : clean;
  }

  private async post(path: string, fields: Record<string, string>) {
    const res = await fetch(`${API}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields).toString(),
    });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { status: 'failed', reason: text.slice(0, 300) };
    }
  }

  /** iFrame API step 1: get a token, then show https://www.paytr.com/odeme/guvenli/<token>. */
  async createIframeToken(req: PaytrTokenRequest) {
    const paymentAmount = String(PaytrClient.kurus(req.amount));
    const userBasket = Buffer.from(
      JSON.stringify(req.basket.map((l) => [l.name.slice(0, 120), l.price.toFixed(2), Math.max(1, Math.round(l.quantity))])),
    ).toString('base64');
    const noInstallment = req.maxInstallment && req.maxInstallment > 1 ? '0' : '1';
    const maxInstallment = String(req.maxInstallment && req.maxInstallment > 1 ? req.maxInstallment : 0);
    const currency = CURRENCY[req.currency || 'TRY'] || 'TL';
    const testMode = this.testMode ? '1' : '0';

    const hashStr =
      this.merchantId + req.userIp + req.merchantOid + req.email + paymentAmount + userBasket + noInstallment + maxInstallment + currency + testMode;

    const result = await this.post('api/get-token', {
      merchant_id: this.merchantId,
      user_ip: req.userIp,
      merchant_oid: req.merchantOid,
      email: req.email,
      payment_amount: paymentAmount,
      paytr_token: this.sign(hashStr + this.merchantSalt),
      user_basket: userBasket,
      debug_on: testMode,
      no_installment: noInstallment,
      max_installment: maxInstallment,
      user_name: req.userName.slice(0, 60) || 'Müşteri',
      user_address: req.userAddress.slice(0, 400) || '-',
      user_phone: req.userPhone.slice(0, 20) || '05000000000',
      merchant_ok_url: `${this.frontendUrl}/payment/result?r=ok&oid=${req.merchantOid}`,
      merchant_fail_url: `${this.frontendUrl}/payment/result?r=fail&oid=${req.merchantOid}`,
      timeout_limit: '30',
      currency,
      test_mode: testMode,
      lang: 'tr',
    });

    if (result.status !== 'success' || !result.token) {
      this.log.warn(`get-token failed for ${req.merchantOid}: ${result.reason || JSON.stringify(result)}`);
      throw new Error(result.reason || 'PayTR could not start the payment.');
    }
    return { token: String(result.token), paymentPageUrl: `${API}/guvenli/${result.token}` };
  }

  /** iFrame API step 2: the notification (callback) PayTR posts to our server. */
  verifyCallback(body: PaytrCallback) {
    if (!body?.merchant_oid || !body?.hash) return false;
    const expected = this.sign(body.merchant_oid + this.merchantSalt + body.status + body.total_amount);
    const a = Buffer.from(expected);
    const b = Buffer.from(String(body.hash));
    return a.length === b.length && timingSafeEqual(a, b);
  }

  /** Full or partial refund of a paid order. */
  async refund(merchantOid: string, amount: number, referenceNo?: string) {
    const returnAmount = amount.toFixed(2);
    const fields: Record<string, string> = {
      merchant_id: this.merchantId,
      merchant_oid: merchantOid,
      return_amount: returnAmount,
      paytr_token: this.sign(this.merchantId + merchantOid + returnAmount + this.merchantSalt),
    };
    if (referenceNo) fields.reference_no = referenceNo.slice(0, 64);
    const result = await this.post('iade', fields);
    if (result.status !== 'success') {
      throw new Error(result.err_msg || result.reason || 'PayTR refused the refund.');
    }
    return result;
  }

  /**
   * Marketplace (Pazaryeri) payout: ask PayTR to send a seller's share of a
   * paid order to their IBAN. Requires PayTR to enable marketplace on the
   * merchant account — check the field list against the marketplace document
   * PayTR sends when they activate it.
   */
  async transferToSeller(t: {
    merchantOid: string;
    transferId: string;
    sellerAmount: number;
    orderTotal: number;
    iban: string;
    accountName: string;
  }) {
    const submerchantAmount = String(PaytrClient.kurus(t.sellerAmount));
    const totalAmount = String(PaytrClient.kurus(t.orderTotal));
    const iban = t.iban.replace(/\s+/g, '').toUpperCase();
    const hashStr = this.merchantId + t.merchantOid + t.transferId + submerchantAmount + totalAmount + t.accountName + iban;
    const result = await this.post('platform/transfer', {
      merchant_id: this.merchantId,
      merchant_oid: t.merchantOid,
      trans_id: t.transferId,
      submerchant_amount: submerchantAmount,
      total_amount: totalAmount,
      transfer_name: t.accountName,
      transfer_iban: iban,
      paytr_token: this.sign(hashStr + this.merchantSalt),
    });
    if (result.status !== 'success') {
      throw new Error(result.err_msg || result.reason || 'PayTR refused the transfer.');
    }
    return result;
  }
}
