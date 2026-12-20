import type { AdminPayoutSplit, PayoutStatus, RefundRequestRecord } from '@/lib/api';

/**
 * Example rows shown on the admin Payouts page while no real payouts exist,
 * so the screen can be reviewed and demoed. They are marked "Sample" in the UI
 * and their actions only change local state — nothing is sent to the API.
 */

export type PayoutRow = AdminPayoutSplit & { order_number?: string; brand_name?: string; sample?: boolean };
export type RefundRow = RefundRequestRecord & { order_number?: string; brand_name?: string; sample?: boolean };

const day = 864e5;
const at = (daysAgo: number) => new Date(Date.now() - daysAgo * day).toISOString();

const SPLITS: Array<[string, string, 'wholesale' | 'retail', number, PayoutStatus, number, string | null]> = [
  // order, brand, scope, gross, status, days ago, hold reason
  ['PCMV45IBF07FE6', 'Own Store', 'wholesale', 1900, 'pending', 1, null],
  ['PCMV46A9KD21Q4', 'dionesse', 'wholesale', 3420, 'pending', 2, null],
  ['PCMV44Z8RT19LM', 'Huf', 'wholesale', 12850, 'approvable', 9, null],
  ['PCMV44X1QW52PA', 'Own Store', 'wholesale', 7600, 'approvable', 11, null],
  ['PCMV43M7HJ08XC', 'dionesse', 'retail', 640, 'approvable', 15, null],
  ['PCMV43B2NV77KE', 'Own Store', 'retail', 2199.98, 'on_hold', 6, 'buyer_dispute'],
  ['PCMV42T5LP31DZ', 'Huf', 'wholesale', 5480, 'on_hold', 18, 'kyc_pending'],
  ['PCMV41C8YU64RB', 'dionesse', 'wholesale', 9310, 'approved', 26, null],
  ['PCMV41A3WE90GT', 'Own Store', 'wholesale', 15400, 'approved', 33, null],
  ['PCMV40Q6ZS25HN', 'Own Store', 'retail', 1300, 'approved', 40, null],
  ['PCMV40D9KM48VY', 'Huf', 'retail', 899.9, 'refunded', 21, null],
  ['PCMV39R4FX13JU', 'dionesse', 'wholesale', 2760, 'cancelled', 45, null],
];

export function sampleSplits(): PayoutRow[] {
  return SPLITS.map(([order, brand, scope, gross, status, ago, hold], i) => {
    const commission = Math.round(gross * (scope === 'wholesale' ? 0.08 : 0.12) * 100) / 100;
    const psp = Math.round(gross * 0.0249 * 100) / 100;
    return {
      id: `sample-split-${i}`,
      transaction_id: `sample-tx-${i}`,
      brand_id: null,
      brand_scope: scope,
      user_id: null,
      order_id: `sample-order-${i}`,
      order_item_id: null,
      gross_amount: gross,
      commission_amount: commission,
      psp_fee_amount: psp,
      net_amount: Math.round((gross - commission - psp) * 100) / 100,
      refunded_amount: status === 'refunded' ? gross : 0,
      payout_status: status,
      payout_eligible_at: at(ago - 14),
      approved_at: status === 'approved' ? at(Math.max(0, ago - 15)) : null,
      hold_reason: hold,
      provider_payment_tx_id: null,
      created_at: at(ago),
      order_number: order,
      brand_name: brand,
      sample: true,
    };
  });
}

export function sampleRefunds(): RefundRow[] {
  const rows: Array<[string, string, 'wholesale' | 'retail', 'full' | 'partial' | 'withdrawal', number, string, string, number]> = [
    ['PCMV43B2NV77KE', 'Own Store', 'retail', 'full', 2199.98, 'damaged_item', 'Sole came apart on first wear.', 2],
    ['PCMV44Z8RT19LM', 'Huf', 'wholesale', 'partial', 1285, 'missing_items', '2 of 24 packs missing from the box.', 4],
    ['PCMV42Q1BB07NM', 'dionesse', 'retail', 'withdrawal', 320, 'changed_mind', '14-day withdrawal, item unopened.', 5],
  ];
  return rows.map(([order, brand, scope, type, amount, reason, description, ago], i) => ({
    id: `sample-refund-${i}`,
    order_id: `sample-order-r${i}`,
    order_scope: scope,
    transaction_id: null,
    requested_by: 'buyer',
    reason,
    description,
    request_type: type,
    requested_amount: amount,
    status: 'open',
    decided_by: null,
    decided_at: null,
    decision_note: null,
    refunded_amount: 0,
    created_at: at(ago),
    order_number: order,
    brand_name: brand,
    sample: true,
  }));
}
