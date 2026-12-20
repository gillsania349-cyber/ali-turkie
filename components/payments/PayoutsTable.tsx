'use client';

import type { PayoutSplitView } from '@/lib/api';

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-700',
  approvable: 'bg-blue-50 text-blue-700',
  approved: 'bg-green-50 text-green-700',
  on_hold: 'bg-amber-50 text-amber-700',
  refunded: 'bg-red-50 text-red-700',
  cancelled: 'bg-gray-100 text-gray-500',
};

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  approvable: 'Ready to release',
  approved: 'Released',
  on_hold: 'On hold',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};

function money(n: number, currency = 'TRY') {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency }).format(n || 0);
}

function fmtDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString();
}

export function exportPayoutsCsv(items: PayoutSplitView[], filename = 'payouts.csv') {
  const header = [
    'Order',
    'Created',
    'Gross',
    'Commission',
    'PSP Fee',
    'Net',
    'Refunded',
    'Status',
    'Eligible At',
    'Approved At',
  ];
  const rows = items.map((s) => [
    s.orderId ?? '',
    fmtDate(s.createdAt),
    s.gross,
    s.commission,
    s.pspFee,
    s.net,
    s.refunded,
    s.status,
    fmtDate(s.eligibleAt),
    fmtDate(s.approvedAt),
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

interface PayoutsTableProps {
  items: PayoutSplitView[];
  currency?: string;
  emptyText?: string;
}

export default function PayoutsTable({
  items,
  currency = 'TRY',
  emptyText = 'No payouts yet.',
}: PayoutsTableProps) {
  if (items.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
        <p className="text-sm text-gray-500">{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-[#FAFAFA] border-b border-gray-200">
            <tr>
              {['Order', 'Date', 'Gross', 'Commission', 'PSP Fee', 'Net', 'Status', 'Release'].map(
                (h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-medium text-[#64748B] uppercase tracking-wider whitespace-nowrap"
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {items.map((s) => (
              <tr key={s.id} className="hover:bg-[#FAFAFA]">
                <td className="px-4 py-3 text-sm text-[#0F172A] font-mono">
                  {s.orderId ? s.orderId.slice(0, 8) : '—'}
                </td>
                <td className="px-4 py-3 text-sm text-[#64748B] whitespace-nowrap">
                  {fmtDate(s.createdAt)}
                </td>
                <td className="px-4 py-3 text-sm text-[#0F172A]">{money(s.gross, currency)}</td>
                <td className="px-4 py-3 text-sm text-[#64748B]">
                  −{money(s.commission, currency)}
                </td>
                <td className="px-4 py-3 text-sm text-[#64748B]">−{money(s.pspFee, currency)}</td>
                <td className="px-4 py-3 text-sm font-semibold text-[#0F172A]">
                  {money(s.net, currency)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      STATUS_BADGE[s.status] || 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {STATUS_LABEL[s.status] || s.status}
                  </span>
                  {s.holdReason && (
                    <span className="block text-[10px] text-amber-600 mt-1">{s.holdReason}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-sm text-[#64748B] whitespace-nowrap">
                  {s.status === 'approved' ? fmtDate(s.approvedAt) : fmtDate(s.eligibleAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
