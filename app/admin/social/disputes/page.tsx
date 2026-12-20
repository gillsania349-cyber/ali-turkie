'use client';

import { useEffect, useState } from 'react';
import { EmptyState, PageHeader, SkeletonRows, StatusChip, StatusTabs, TableShell, formatDate } from '@/components/dashboard/DashUi';
import { adminFetch } from '@/components/admin/adminFetch';

type Dispute = {
  id: string;
  offer_id: string;
  reason: string;
  status: string;
  resolution: string | null;
  message_count: number;
  owner: string | null;
  offerer: string | null;
  opened_by: 'owner' | 'offerer' | null;
  created_at: string;
  updated_at: string;
};
type Detail = {
  id: string;
  status: string;
  reason: string;
  resolution: string | null;
  offer: { owner?: string; offerer?: string; status?: string; cash_diff?: number };
  messages: { id: string; body: string | null; image_urls: string[]; at: string; author: { role: string; name: string | null } }[];
};

const REASONS: Record<string, string> = {
  not_received: 'Item not received',
  not_as_described: 'Not as described',
  damaged: 'Arrived damaged',
  wrong_item: 'Wrong item',
  other: 'Other',
};

function DisputePanel({ id, onChanged }: { id: string; onChanged: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const [text, setText] = useState('');
  const [resolution, setResolution] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    adminFetch<Detail>(`/admin/social/swap-disputes/${id}`).then(setD).catch((e) => setError(e.message));
  }, [id]);

  const run = async (fn: () => Promise<Detail>) => {
    setBusy(true);
    setError('');
    try {
      setD(await fn());
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  if (!d) return <p className="p-4 text-sm text-[#64748B]">{error || 'Loading…'}</p>;
  const closed = d.status === 'resolved';
  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <StatusChip status={d.status} />
        <span className="text-[#475569]">{REASONS[d.reason] ?? d.reason}</span>
        <span className="text-[#94A3B8]">
          Owner @{d.offer.owner} · Offerer @{d.offer.offerer} · swap {d.offer.status}
          {d.offer.cash_diff ? ` · ₺${d.offer.cash_diff} top-up` : ''}
        </span>
      </div>
      <ol className="space-y-2">
        {d.messages.map((m) => (
          <li key={m.id} className={`rounded-xl border p-3 text-sm ${m.author.role === 'staff' ? 'border-sky-200 bg-sky-50' : 'border-[#E2E8F0] bg-white'}`}>
            <p className="mb-1 text-xs font-semibold text-[#64748B]">
              {m.author.role === 'staff' ? 'Moderation team' : `${m.author.role === 'owner' ? 'Listing owner' : 'Offerer'}${m.author.name ? ` @${m.author.name}` : ''}`} · {formatDate(m.at)}
            </p>
            {m.body ? <p className="whitespace-pre-line text-[#0F172A]">{m.body}</p> : null}
            {m.image_urls.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {m.image_urls.map((u) => (
                  <a key={u} href={u} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u} alt="Evidence" className="h-20 w-20 rounded-lg object-cover" />
                  </a>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ol>
      {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
      {!closed && (
        <div className="space-y-2">
          <textarea
            className="w-full rounded-xl border border-[#E2E8F0] p-3 text-sm outline-none focus:border-[#94A3B8]"
            rows={2}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Message to both sides (e.g. ask for a photo of the package)"
          />
          <button
            type="button"
            disabled={busy || !text.trim()}
            onClick={() => void run(async () => {
              const r = await adminFetch<Detail>(`/admin/social/swap-disputes/${id}/messages`, { method: 'POST', body: { body: text } });
              setText('');
              return r;
            })}
            className="h-9 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white disabled:opacity-40"
          >
            Send message
          </button>
        </div>
      )}
      <div className="space-y-2 border-t border-[#F1F5F9] pt-4">
        {!closed ? (
          <>
            <textarea
              className="w-full rounded-xl border border-[#E2E8F0] p-3 text-sm outline-none focus:border-[#94A3B8]"
              rows={2}
              maxLength={1000}
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              placeholder="Resolution shown to both sides (required to resolve)"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || !resolution.trim()}
                onClick={() => void run(() => adminFetch<Detail>(`/admin/social/swap-disputes/${id}/status`, { method: 'PATCH', body: { status: 'resolved', resolution } }))}
                className="h-9 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white disabled:opacity-40"
              >
                Resolve
              </button>
              {d.status !== 'escalated' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(() => adminFetch<Detail>(`/admin/social/swap-disputes/${id}/status`, { method: 'PATCH', body: { status: 'escalated' } }))}
                  className="h-9 rounded-lg border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-700"
                >
                  Escalate
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-[#475569]">
              <b>Resolution:</b> {d.resolution}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(() => adminFetch<Detail>(`/admin/social/swap-disputes/${id}/status`, { method: 'PATCH', body: { status: 'open' } }))}
              className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A]"
            >
              Reopen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminSwapDisputesPage() {
  const [status, setStatus] = useState('open');
  const [data, setData] = useState<{ disputes: Dispute[]; statusCounts: Record<string, number> } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminFetch<{ disputes: Dispute[]; statusCounts: Record<string, number> }>(`/admin/social/swap-disputes?status=${status}`)
      .then((d) => !cancelled && (setData(d), setError('')))
      .catch((e) => !cancelled && (setError(e.message), setData({ disputes: [], statusCounts: {} })));
    return () => {
      cancelled = true;
    };
  }, [status, version]);

  const c = data?.statusCounts || {};
  return (
    <div className="px-6 py-6 md:px-8 md:py-8">
      <PageHeader title="Swap disputes" description="Problems with social swaps. Read both sides and the photos, message them, then resolve, escalate or reopen." />
      <div className="mb-4">
        <StatusTabs
          value={status}
          onChange={(v) => {
            setStatus(v);
            setOpen(null);
          }}
          options={[
            { value: 'open', label: 'Open', count: c.open || 0 },
            { value: 'escalated', label: 'Escalated', count: c.escalated || 0 },
            { value: 'resolved', label: 'Resolved', count: c.resolved || 0 },
            { value: 'all', label: 'All' },
          ]}
        />
      </div>
      {error ? <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      <TableShell>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-bold uppercase tracking-wide text-[#0F172A]">
              <tr>
                <th className="px-4 py-3">Problem</th>
                <th className="px-4 py-3">Swap</th>
                <th className="px-4 py-3">Messages</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <SkeletonRows cols={5} />
              ) : data.disputes.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState title="No disputes here" text="When someone reports a problem with a swap, it shows up here." />
                  </td>
                </tr>
              ) : (
                data.disputes.flatMap((d) => [
                  <tr key={d.id} className="cursor-pointer border-t border-[#F1F5F9] hover:bg-[#F8FAFC]" onClick={() => setOpen(open === d.id ? null : d.id)}>
                    <td className="px-4 py-3">
                      <span className="font-medium text-[#0F172A]">{REASONS[d.reason] ?? d.reason}</span>
                      <span className="block text-xs text-[#94A3B8]">Opened by the {d.opened_by === 'owner' ? 'listing owner' : 'offerer'}</span>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">
                      @{d.owner} ⇄ @{d.offerer}
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{d.message_count}</td>
                    <td className="px-4 py-3 text-[#64748B]">{formatDate(d.updated_at)}</td>
                    <td className="px-4 py-3">
                      <StatusChip status={d.status} />
                    </td>
                  </tr>,
                  open === d.id ? (
                    <tr key={`${d.id}-detail`} className="bg-[#F8FAFC]">
                      <td colSpan={5}>
                        <DisputePanel id={d.id} onChanged={() => setVersion((v) => v + 1)} />
                      </td>
                    </tr>
                  ) : null,
                ])
              )}
            </tbody>
          </table>
        </div>
      </TableShell>
    </div>
  );
}
