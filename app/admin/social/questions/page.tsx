'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { EmptyState, PageHeader, SkeletonRows, StatusChip, StatusTabs, TableShell, formatDate } from '@/components/dashboard/DashUi';
import { adminFetch } from '@/components/admin/adminFetch';

type Row = {
  id: string;
  product_id: string;
  product_title: string;
  body: string;
  answer: string | null;
  hidden: boolean;
  hidden_by: string | null;
  reports: number;
  reasons: string[];
  asker: string | null;
  seller: string | null;
  created_at: string;
};

const ACTIONS: { action: string; label: string; tone: string; show: (q: Row) => boolean }[] = [
  { action: 'hide', label: 'Hide', tone: 'bg-[#0F172A] text-white hover:bg-black', show: (q) => q.hidden_by !== 'moderator' },
  { action: 'dismiss', label: 'Keep (dismiss reports)', tone: 'border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]', show: (q) => q.reports > 0 && !q.hidden },
  { action: 'restore', label: 'Show again', tone: 'border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]', show: (q) => q.hidden },
  { action: 'delete', label: 'Delete', tone: 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50', show: () => true },
];

export default function AdminReportedQuestionsPage() {
  const [filter, setFilter] = useState('reported');
  const [data, setData] = useState<{ pending: number; questions: Row[] } | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminFetch<{ pending: number; questions: Row[] }>(`/admin/social/questions?filter=${filter}`)
      .then((d) => !cancelled && (setData(d), setError('')))
      .catch((e) => !cancelled && (setError(e.message), setData({ pending: 0, questions: [] })));
    return () => {
      cancelled = true;
    };
  }, [filter, version]);

  const act = async (q: Row, action: string) => {
    if (action === 'delete' && !window.confirm('Delete this question for good?')) return;
    try {
      await adminFetch(`/admin/social/questions/${q.id}/${action}`, { method: 'POST' });
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the question.');
    }
  };

  return (
    <div className="px-6 py-6 md:px-8 md:py-8">
      <PageHeader
        title="Reported questions"
        description="Public product questions people reported. Three reports hide a question automatically until you decide."
      />
      <div className="mb-4">
        <StatusTabs
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'reported', label: 'Needs review', count: data?.pending },
            { value: 'hidden', label: 'Hidden' },
            { value: 'all', label: 'All' },
          ]}
        />
      </div>
      {error ? <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      <TableShell>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-bold uppercase tracking-wide text-[#0F172A]">
              <tr>
                <th className="px-4 py-3">Question</th>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Reports</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <SkeletonRows cols={5} />
              ) : data.questions.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState title="Nothing to review" text="Reported questions show up here." />
                  </td>
                </tr>
              ) : (
                data.questions.map((q) => (
                  <tr key={q.id} className="border-t border-[#F1F5F9] align-top hover:bg-[#F8FAFC]">
                    <td className="max-w-[340px] px-4 py-3">
                      <p className="font-medium text-[#0F172A]">{q.body}</p>
                      {q.answer ? <p className="mt-1 text-xs text-[#64748B]">Answer: {q.answer}</p> : null}
                      <p className="mt-1 text-xs text-[#94A3B8]">
                        {q.asker ? `@${q.asker}` : 'Unknown'} · {formatDate(q.created_at)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/social/product/${q.product_id}`} target="_blank" className="font-medium text-[#0F172A] hover:underline">
                        {q.product_title}
                      </Link>
                      <p className="text-xs text-[#64748B]">{q.seller ? `Seller @${q.seller}` : ''}</p>
                    </td>
                    <td className="px-4 py-3">
                      <b className="text-[#0F172A]">{q.reports}</b>
                      {q.reasons.length ? <p className="text-xs text-[#64748B]">{q.reasons.join(', ')}</p> : null}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={q.hidden ? 'hidden' : 'active'} />
                      {q.hidden_by ? <p className="mt-1 text-xs text-[#94A3B8]">by {q.hidden_by}</p> : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {ACTIONS.filter((a) => a.show(q)).map((a) => (
                          <button key={a.action} type="button" onClick={() => void act(q, a.action)} className={`h-8 rounded-lg px-3 text-xs font-semibold ${a.tone}`}>
                            {a.label}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </TableShell>
    </div>
  );
}
