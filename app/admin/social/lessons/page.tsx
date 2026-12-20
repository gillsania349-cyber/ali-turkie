'use client';

import { useEffect, useState } from 'react';
import { EmptyState, PageHeader, SkeletonRows, StatusChip, StatusTabs, TableShell, formatDate } from '@/components/dashboard/DashUi';
import { adminFetch } from '@/components/admin/adminFetch';

type Lesson = {
  id: string;
  topic: string | null;
  mode: string | null;
  scheduled_at: string | null;
  status: string;
  student: string | null;
  tutor: string | null;
  student_answer: string | null;
  tutor_answer: string | null;
  resolution_note: string | null;
  updated_at: string;
};

const ANSWERS: Record<string, string> = {
  yes: 'Lesson happened',
  tutor_no_show: 'Teacher didn’t show',
  held: 'Lesson held',
  student_no_show: 'Student didn’t show',
  admit_no_show: 'Admits not showing',
};

const OUTCOMES: [string, string, string][] = [
  ['held', 'Lesson was held', 'Counts for the teacher; the student can review.'],
  ['no_show_tutor', 'Teacher didn’t show', 'Lowers the teacher’s reliability rate.'],
  ['no_show_student', 'Student didn’t show', 'Lowers the student’s reliability rate.'],
];

function Decide({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const [outcome, setOutcome] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await adminFetch(`/admin/social/lesson-disputes/${lesson.id}/resolve`, { method: 'POST', body: { outcome, note } });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the decision.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3 p-4">
      <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
        {OUTCOMES.map(([k, title, sub]) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={outcome === k}
            onClick={() => setOutcome(k)}
            className={`rounded-xl border-2 p-3 text-left text-sm ${outcome === k ? 'border-[#0F172A] bg-white' : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'}`}
          >
            <b className="block text-[#0F172A]">{title}</b>
            <span className="text-xs text-[#64748B]">{sub}</span>
          </button>
        ))}
      </div>
      <textarea
        className="w-full rounded-xl border border-[#E2E8F0] p-3 text-sm outline-none focus:border-[#94A3B8]"
        rows={2}
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Short note both sides will see in their lesson chat"
      />
      {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
      <button type="button" disabled={busy || !outcome || !note.trim()} onClick={() => void submit()} className="h-9 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white disabled:opacity-40">
        Save decision
      </button>
    </div>
  );
}

export default function AdminLessonDisputesPage() {
  const [status, setStatus] = useState('disputed');
  const [data, setData] = useState<{ disputed: number; lessons: Lesson[] } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminFetch<{ disputed: number; lessons: Lesson[] }>(`/admin/social/lesson-disputes?status=${status}`)
      .then((d) => !cancelled && (setData(d), setError('')))
      .catch((e) => !cancelled && (setError(e.message), setData({ disputed: 0, lessons: [] })));
    return () => {
      cancelled = true;
    };
  }, [status, version]);

  return (
    <div className="px-6 py-6 md:px-8 md:py-8">
      <PageHeader
        title="Lesson disputes"
        description="Lessons where the student and the teacher gave different answers. Decide what happened; both sides see your note."
      />
      <div className="mb-4">
        <StatusTabs
          value={status}
          onChange={(v) => {
            setStatus(v);
            setOpen(null);
          }}
          options={[
            { value: 'disputed', label: 'To decide', count: data?.disputed },
            { value: 'all', label: 'Decided by support' },
          ]}
        />
      </div>
      {error ? <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      <TableShell>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-bold uppercase tracking-wide text-[#0F172A]">
              <tr>
                <th className="px-4 py-3">Lesson</th>
                <th className="px-4 py-3">Student says</th>
                <th className="px-4 py-3">Teacher says</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <SkeletonRows cols={5} />
              ) : data.lessons.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState title="Nothing to decide" text="Disagreements about no-shows show up here." />
                  </td>
                </tr>
              ) : (
                data.lessons.flatMap((l) => [
                  <tr key={l.id} className="border-t border-[#F1F5F9] align-top hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3">
                      <span className="font-medium text-[#0F172A]">{l.topic || 'Lesson'}</span>
                      <span className="block text-xs text-[#94A3B8]">
                        @{l.student} with @{l.tutor} · {l.mode || ''} · {formatDate(l.scheduled_at)}
                      </span>
                      {l.resolution_note ? <span className="mt-1 block text-xs text-[#475569]">Note: {l.resolution_note}</span> : null}
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{l.student_answer ? ANSWERS[l.student_answer] ?? l.student_answer : '—'}</td>
                    <td className="px-4 py-3 text-[#475569]">{l.tutor_answer ? ANSWERS[l.tutor_answer] ?? l.tutor_answer : '—'}</td>
                    <td className="px-4 py-3">
                      <StatusChip status={l.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {l.status === 'disputed' ? (
                        <button type="button" onClick={() => setOpen(open === l.id ? null : l.id)} className="h-8 rounded-lg bg-[#0F172A] px-3 text-xs font-semibold text-white">
                          Decide
                        </button>
                      ) : null}
                    </td>
                  </tr>,
                  open === l.id ? (
                    <tr key={`${l.id}-decide`} className="bg-[#F8FAFC]">
                      <td colSpan={5}>
                        <Decide
                          lesson={l}
                          onDone={() => {
                            setOpen(null);
                            setVersion((v) => v + 1);
                          }}
                        />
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
