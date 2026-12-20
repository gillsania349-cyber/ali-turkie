'use client';

import { useEffect, useState } from 'react';
import { tokenStorage } from '@/lib/auth';
import { subMerchantApi, type SubMerchantBrandScope, type SubMerchantRecord } from '@/lib/api';

interface Props {
  brandScope: SubMerchantBrandScope;
  brandId: string;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: 'bg-gray-100 text-gray-700' },
  submitted: { label: 'Submitted', cls: 'bg-blue-50 text-blue-700' },
  active: { label: 'Active', cls: 'bg-[#16A34A]/10 text-[#16A34A]' },
  rejected: { label: 'Onboarding failed', cls: 'bg-red-50 text-red-700' },
  suspended: { label: 'Suspended', cls: 'bg-amber-50 text-amber-700' },
};

/** Admin-side sub-merchant (payout account) status + retry control for a brand. */
export default function AdminSubMerchantPanel({ brandScope, brandId }: Props) {
  const [record, setRecord] = useState<(SubMerchantRecord & { id: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [message, setMessage] = useState('');

  const load = async () => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const r = await subMerchantApi.adminByBrand(brandScope, brandId, token);
      setRecord(r as (SubMerchantRecord & { id: string }) | null);
    } catch {
      setRecord(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brandScope, brandId]);

  const handleRetry = async () => {
    if (!record) return;
    setMessage('');
    try {
      setRetrying(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const res = await subMerchantApi.adminSubmit(record.id, token);
      setMessage(
        res.status === 'active'
          ? 'Sub-merchant is now active.'
          : `Submission returned: ${res.status}.`,
      );
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Retry failed');
    } finally {
      setRetrying(false);
    }
  };

  if (loading) {
    return <p className="text-xs text-[#64748B]">Checking payout account…</p>;
  }

  return (
    <div className="rounded-xl border border-gray-200 p-4 bg-[#FAFAFA]">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <p className="text-xs font-medium text-[#64748B] uppercase tracking-wide">
            Payout Account (PayTR)
          </p>
          {record ? (
            <div className="mt-1 flex items-center gap-2">
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${
                  STATUS_BADGE[record.status]?.cls || 'bg-gray-100 text-gray-700'
                }`}
              >
                {STATUS_BADGE[record.status]?.label || record.status}
              </span>
              {record.sub_merchant_key && (
                <span className="text-xs text-[#64748B]">key: {record.sub_merchant_key}</span>
              )}
            </div>
          ) : (
            <p className="mt-1 text-xs text-[#64748B]">
              Seller has not submitted payout details yet.
            </p>
          )}
        </div>
        {record && record.status !== 'active' && (
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 text-[#0F172A] hover:bg-white disabled:opacity-50"
          >
            {retrying ? 'Retrying…' : 'Retry sub-merchant creation'}
          </button>
        )}
      </div>
      {message && <p className="mt-2 text-xs text-[#0F172A]">{message}</p>}
    </div>
  );
}
