'use client';

import { useState } from 'react';
import { tokenStorage } from '@/lib/auth';
import { refundsApi, type DisputeEvidenceItem } from '@/lib/api';

interface Props {
  transactionId: string;
  orderId?: string;
  onUploaded?: () => void;
}

const TYPES: { value: DisputeEvidenceItem['evidenceType']; label: string }[] = [
  { value: 'invoice', label: 'Invoice' },
  { value: 'shipping_proof', label: 'Shipping proof' },
  { value: 'delivery_proof', label: 'Delivery proof' },
  { value: 'correspondence', label: 'Buyer correspondence' },
  { value: 'other', label: 'Other' },
];

/**
 * Phase 6 — chargeback dispute evidence. Sellers paste document URLs (already
 * hosted, e.g. invoice PDF, courier tracking screenshot) to defend a chargeback.
 * The backend stores them against the payment transaction for admin review.
 */
export default function DisputeEvidenceUpload({ transactionId, orderId, onUploaded }: Props) {
  const [rows, setRows] = useState<DisputeEvidenceItem[]>([
    { evidenceType: 'invoice', fileUrl: '', fileName: '', notes: '' },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const update = (i: number, patch: Partial<DisputeEvidenceItem>) =>
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const addRow = () =>
    setRows((rs) => [...rs, { evidenceType: 'other', fileUrl: '', fileName: '', notes: '' }]);

  const removeRow = (i: number) => setRows((rs) => rs.filter((_, idx) => idx !== i));

  const submit = async () => {
    setError('');
    setMessage('');
    const valid = rows.filter((r) => r.fileUrl.trim());
    if (valid.length === 0) {
      setError('Add at least one document URL.');
      return;
    }
    try {
      setSubmitting(true);
      const token = tokenStorage.getAccessToken();
      if (!token) {
        setError('You are not signed in.');
        return;
      }
      await refundsApi.uploadEvidence({ transactionId, orderId, evidence: valid }, token);
      setMessage('Evidence submitted. Our team will review it against the chargeback.');
      setRows([{ evidenceType: 'invoice', fileUrl: '', fileName: '', notes: '' }]);
      onUploaded?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit evidence');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <div key={i} className="rounded-lg border border-gray-200 p-3 space-y-2">
          <div className="flex gap-2">
            <select
              value={row.evidenceType}
              onChange={(e) =>
                update(i, { evidenceType: e.target.value as DisputeEvidenceItem['evidenceType'] })
              }
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => removeRow(i)}
                className="px-2 text-sm text-red-600 hover:underline"
              >
                Remove
              </button>
            )}
          </div>
          <input
            type="url"
            value={row.fileUrl}
            onChange={(e) => update(i, { fileUrl: e.target.value })}
            placeholder="https://… document URL"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <input
            type="text"
            value={row.fileName || ''}
            onChange={(e) => update(i, { fileName: e.target.value })}
            placeholder="File name (optional)"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <input
            type="text"
            value={row.notes || ''}
            onChange={(e) => update(i, { notes: e.target.value })}
            placeholder="Notes (optional)"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
        </div>
      ))}

      {message && <p className="text-xs text-green-700">{message}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={addRow}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-gray-50"
        >
          + Add document
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={submitting}
          className="px-4 py-2 bg-[#18181B] text-white rounded-lg text-sm font-medium hover:bg-[#0F172A] disabled:opacity-50"
        >
          {submitting ? 'Submitting…' : 'Submit evidence'}
        </button>
      </div>
    </div>
  );
}
