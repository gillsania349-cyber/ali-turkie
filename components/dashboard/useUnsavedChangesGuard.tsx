'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Warns before leaving a form with unsaved edits.
 *
 * `snapshot` is any string that changes whenever the form changes (e.g. JSON of
 * its state). The first snapshot after `ready` becomes the "saved" state; call
 * `markSaved()` after a successful save. While the form differs from the saved
 * state, clicking a link away shows a dialog (Save / Discard / Keep editing), and
 * closing or reloading the tab shows the browser's own warning.
 */
export function useUnsavedChangesGuard({
  snapshot,
  ready,
  onSave,
}: {
  snapshot: string;
  ready: boolean;
  onSave: () => Promise<boolean>;
}) {
  const router = useRouter();
  const latest = useRef(snapshot);
  latest.current = snapshot;
  const [baseline, setBaseline] = useState<string | null>(null);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Take the baseline a moment after loading, so values filled in automatically
  // on load (VAT, totals…) don't count as edits.
  useEffect(() => {
    if (!ready || baseline !== null) return;
    const t = window.setTimeout(() => setBaseline(latest.current), 800);
    return () => window.clearTimeout(t);
  }, [ready, baseline]);

  const dirty = baseline !== null && snapshot !== baseline;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const markSaved = useCallback(() => setBaseline(latest.current), []);

  // Closing / reloading the tab.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Clicking any link that leaves this page.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!dirtyRef.current || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      e.stopPropagation();
      setPendingHref(url.pathname + url.search + url.hash);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  const leave = (href: string) => {
    dirtyRef.current = false;
    setPendingHref(null);
    router.push(href);
  };

  const dialog = pendingHref ? (
    <div
      className="fixed inset-0 z-[600] flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unsaved-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) setPendingHref(null);
      }}
    >
      <div className="w-full max-w-[30rem] overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex gap-4 p-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="M12 9v4M12 17h.01" strokeLinecap="round" />
              <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinejoin="round" />
            </svg>
          </span>
          <div>
            <h2 id="unsaved-title" className="text-lg font-semibold text-[#0F172A]">
              You have unsaved changes
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
              Save them before you leave, or they will be lost.
            </p>
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-[#F1F5F9] bg-[#F8FAFC] px-6 py-4 sm:flex-row sm:items-center">
          <button
            type="button"
            disabled={saving}
            onClick={() => setPendingHref(null)}
            className="h-10 whitespace-nowrap rounded-xl px-3 text-sm font-medium text-[#475569] hover:bg-white disabled:opacity-50 sm:mr-auto"
          >
            Keep editing
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => leave(pendingHref)}
            className="h-10 whitespace-nowrap rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            Discard
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              const ok = await onSave().catch(() => false);
              setSaving(false);
              if (ok) {
                markSaved();
                leave(pendingHref);
              } else {
                setPendingHref(null); // the form shows what went wrong
              }
            }}
            className="h-10 whitespace-nowrap rounded-xl bg-[#18181B] px-5 text-sm font-semibold !text-white hover:bg-[#0F172A] disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return { dirty, markSaved, dialog };
}
