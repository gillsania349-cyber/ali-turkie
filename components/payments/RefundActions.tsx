'use client';

import { useEffect, useState } from 'react';
import { tokenStorage } from '@/lib/auth';
import {
  refundsApi,
  type CreateRefundRequest,
  type PaymentOrderScope,
  type RefundRequestRecord,
  type RefundRequestReason,
} from '@/lib/api';

interface RefundActionsProps {
  orderId: string;
  orderScope: PaymentOrderScope;
  /** Order total, used as the default requested amount. */
  totalAmount: number;
  /** Order lifecycle status (e.g. 'pending','shipped','delivered','cancelled'). */
  orderStatus: string;
  paymentStatus: string;
  /** ISO date the order was delivered; 14-day window is measured from here. */
  deliveredAt?: string | null;
}

const REASONS: { value: RefundRequestReason; label: string }[] = [
  { value: 'buyer_request', label: 'Changed my mind' },
  { value: 'damaged', label: 'Arrived damaged' },
  { value: 'wrong_item', label: 'Wrong item' },
  { value: 'not_delivered', label: 'Never delivered' },
  { value: 'other', label: 'Other' },
];

const WITHDRAWAL_DAYS = 14;

export default function RefundActions({
  orderId,
  orderScope,
  totalAmount,
  orderStatus,
  paymentStatus,
  deliveredAt,
}: RefundActionsProps) {
  const [existing, setExisting] = useState<RefundRequestRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [reason, setReason] = useState<RefundRequestReason>('buyer_request');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState(totalAmount);

  // Is the order still cancellable (not yet shipped)?
  const cancellable = ['pending', 'confirmed', 'processing', 'accepted'].includes(
    orderStatus,
  ) && paymentStatus === 'paid';

  // 14-day withdrawal window (B2C retail): opens at delivery, closes 14 days later.
  const withinWithdrawal = (() => {
    if (orderScope !== 'retail' || !deliveredAt) return false;
    const delivered = new Date(deliveredAt).getTime();
    if (Number.isNaN(delivered)) return false;
    const due = delivered + WITHDRAWAL_DAYS * 24 * 60 * 60 * 1000;
    // Must be after delivery AND before the window closes.
    return Date.now() >= delivered && Date.now() <= due;
  })();

  const dueDateLabel = (() => {
    if (!deliveredAt) return null;
    const due = new Date(new Date(deliveredAt).getTime() + WITHDRAWAL_DAYS * 24 * 60 * 60 * 1000);
    return due.toLocaleDateString();
  })();

  useEffect(() => {
    const load = async () => {
      try {
        const token = tokenStorage.getAccessToken();
        if (!token) return;
        const mine = await refundsApi.myRequests(token);
        const match = mine.find((r) => r.order_id === orderId);
        if (match) setExisting(match);
      } catch {
        /* non-fatal */
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [orderId]);

  const submit = async (requestType: CreateRefundRequest['requestType']) => {
    setError('');
    setMessage('');
    if (amount <= 0 || amount > totalAmount) {
      setError(`Amount must be between 0 and ${totalAmount}.`);
      return;
    }
    try {
      setSubmitting(true);
      const token = tokenStorage.getAccessToken();
      if (!token) {
        setError('You are not signed in.');
        return;
      }
      const created = await refundsApi.createRequest(
        {
          orderId,
          orderScope,
          reason,
          description: description || undefined,
          requestType,
          requestedAmount: amount,
        },
        token,
      );
      setExisting(created);
      setOpen(false);
      setMessage('Your request has been submitted. We will email you once it is reviewed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return null;

  // Nothing to offer if not paid.
  if (paymentStatus !== 'paid' && !existing) return null;

  return (
    <div className="border-t border-gray-200 mt-6 pt-6">
      <h3 className="text-sm font-semibold text-[#0F172A] mb-2">Returns &amp; Refunds</h3>

      {existing ? (
        <div className="rounded-lg border border-gray-200 p-3 bg-gray-50">
          <p className="text-xs text-[#64748B]">
            Refund request status:{' '}
            <span className="font-medium text-[#0F172A] capitalize">{existing.status}</span>
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {existing.request_type === 'withdrawal' ? '14-day withdrawal' : 'Refund'} •{' '}
            {existing.requested_amount} requested
          </p>
        </div>
      ) : (
        <>
          {withinWithdrawal && (
            <p className="text-xs text-[#16A34A] mb-3">
              You can withdraw from this purchase until {dueDateLabel} (14-day right).
            </p>
          )}

          {message && <p className="text-xs text-green-700 mb-2">{message}</p>}
          {error && <p className="text-xs text-red-600 mb-2">{error}</p>}

          {!open ? (
            <div className="space-y-2">
              {(withinWithdrawal || cancellable) ? (
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-gray-50 transition-colors"
                >
                  {cancellable ? 'Cancel / Request refund' : 'Request refund (14-day)'}
                </button>
              ) : (
                <p className="text-xs text-[#64748B]">
                  This order is no longer eligible for self-service refund. Contact support
                  for help with a dispute.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Reason</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value as RefundRequestReason)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  {REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  Amount (max {totalAmount})
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalAmount}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  Details (optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none"
                  placeholder="Tell us what happened"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    submit(withinWithdrawal && !cancellable ? 'withdrawal' : 'full')
                  }
                  className="flex-1 px-4 py-2 bg-[#18181B] text-white rounded-lg text-sm font-medium hover:bg-[#0F172A] disabled:opacity-50"
                >
                  {submitting ? 'Submitting…' : 'Submit request'}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
