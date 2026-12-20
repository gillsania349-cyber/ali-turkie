'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { brandApi, retailBrandApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import { useUi } from '@/components/i18n/UiText';

type Section = 'wholesale' | 'retail';

type Thread = {
  id: string;
  subject: string;
  customerName?: string | null;
  customerEmail?: string | null;
  status?: string;
  sellerUnread?: number;
  preview?: string | null;
  lastMessageAt?: string;
  messages?: Array<{
    id: string;
    senderRole: 'customer' | 'seller' | string;
    body: string;
    createdAt: string;
  }>;
};

function fmt(iso?: string) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    if (sameDay) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return iso;
  }
}

function fmtFull(iso?: string) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function initials(name?: string | null, email?: string | null) {
  const raw = (name || email || 'B').trim();
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return raw.slice(0, 2).toUpperCase();
}

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-[#d48aa6] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
      {count > 99 ? '99+' : count}
    </span>
  );
}

export default function SellerMessages({ section }: { section: Section }) {
  const ui = useUi();
  const client = section === 'retail' ? retailBrandApi : brandApi;
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [active, setActive] = useState<Thread | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const bumpSidebar = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('seller:notifications'));
    }
  };

  const loadList = async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      if (typeof client.listMessages !== 'function') {
        throw new Error(ui('Messaging API is unavailable. Refresh the page.', 'Mesaj API’si kullanılamıyor. Sayfayı yenileyin.'));
      }
      const rows = (await client.listMessages(token)) as Thread[];
      setThreads(Array.isArray(rows) ? rows : []);
      bumpSidebar();
    } catch (err: any) {
      // A seller without a store in this section gets a 404 "Brand not found" from the API.
      const noStore = /brand not found|do not have a store/i.test(String(err?.message || ''));
      setError(
        noStore
          ? ui('You do not have a store yet.', 'Henüz bir mağazanız yok.')
          : err?.message || ui('Could not load messages', 'Mesajlar yüklenemedi'),
      );
      setThreads([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setActiveId(null);
    setActive(null);
    setMobileShowChat(false);
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [active?.messages?.length, activeId]);

  const openThread = async (id: string) => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    setActiveId(id);
    setMobileShowChat(true);
    setError('');
    try {
      const row = (await client.getMessageThread(id, token)) as Thread;
      setActive(row);
      setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, sellerUnread: 0 } : t)));
      bumpSidebar();
    } catch (err: any) {
      setError(err?.message || ui('Could not open conversation', 'Konuşma açılamadı'));
    }
  };

  const onReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeId || !reply.trim()) return;
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    setSending(true);
    setError('');
    try {
      const row = (await client.replyMessage(activeId, reply.trim(), token)) as Thread;
      setActive(row);
      setReply('');
      await loadList();
    } catch (err: any) {
      setError(err?.message || ui('Could not send reply', 'Yanıt gönderilemedi'));
    } finally {
      setSending(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => {
      const hay = `${t.customerName || ''} ${t.customerEmail || ''} ${t.subject || ''} ${t.preview || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [threads, query]);

  const unreadTotal = useMemo(
    () => threads.reduce((n, t) => n + Math.max(0, Number(t.sellerUnread) || 0), 0),
    [threads],
  );

  const listPane = (
    <aside className="flex h-full min-h-0 flex-col border-r border-[#EEF2F7] bg-white">
      <div className="border-b border-[#EEF2F7] px-4 py-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#0F172A]">{ui('Customers', 'Müşteriler')}</h2>
          <Badge count={unreadTotal} />
        </div>
        <label className="relative block">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z" />
            </svg>
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ui('Search customers…', 'Müşteri ara…')}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#CBD5E1] focus:bg-white"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-2 p-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-[#F1F5F9]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[#64748B]">
            {threads.length === 0
              ? ui('No messages yet. Buyers can contact you from your brand page.', 'Henüz mesaj yok. Alıcılar marka sayfanızdan size ulaşabilir.')
              : ui('No customers match your search.', 'Aramanızla eşleşen müşteri yok.')}
          </div>
        ) : (
          <ul>
            {filtered.map((t) => {
              const on = t.id === activeId;
              const unread = Math.max(0, Number(t.sellerUnread) || 0);
              const name = t.customerName || t.customerEmail || ui('Buyer', 'Alıcı');
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => openThread(t.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                      on ? 'bg-[#F8FAFC] ring-inset ring-[#E2E8F0]' : 'hover:bg-[#FAFBFC]'
                    } ${unread > 0 ? 'bg-[#FFF7FB]/70' : ''}`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        unread > 0 ? 'bg-[#d48aa6] text-white' : 'bg-[#EEF2F7] text-[#475569]'
                      }`}
                    >
                      {initials(t.customerName, t.customerEmail)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${unread > 0 ? 'font-bold text-[#0F172A]' : 'font-semibold text-[#0F172A]'}`}>
                          {name}
                        </span>
                        <span className="shrink-0 text-[11px] text-[#94A3B8]">{fmt(t.lastMessageAt)}</span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-[#64748B]">{t.preview || t.subject}</span>
                        <Badge count={unread} />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );

  const chatPane = (
    <section className="flex h-full min-h-0 flex-col bg-[#FAFBFC]">
      {!active ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#94A3B8] shadow-sm ring-1 ring-[#E2E8F0]">
            <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.6}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a8.5 8.5 0 0 1-8.5 8.5H7l-4 3V12A8.5 8.5 0 1 1 21 12Z" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">{ui('Select a customer', 'Bir müşteri seçin')}</p>
            <p className="mt-1 max-w-xs text-sm text-[#64748B]">
              {ui('Choose a conversation on the left to read and reply.', 'Okumak ve yanıtlamak için soldan bir konuşma seçin.')}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3 border-b border-[#EEF2F7] bg-white px-4 py-3 sm:px-5">
            <button
              type="button"
              className="rounded-lg p-2 text-[#64748B] hover:bg-[#F1F5F9] lg:hidden"
              onClick={() => setMobileShowChat(false)}
              aria-label={ui('Back to customers', 'Müşterilere dön')}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF2F7] text-xs font-bold text-[#475569]">
              {initials(active.customerName, active.customerEmail)}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold text-[#0F172A]">
                {active.customerName || active.customerEmail || ui('Buyer', 'Alıcı')}
              </h2>
              <p className="truncate text-xs text-[#64748B]">
                {active.subject}
                {active.customerEmail ? ` · ${active.customerEmail}` : ''}
              </p>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
            {(active.messages || []).map((m) => {
              const mine = m.senderRole === 'seller';
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[min(100%,28rem)] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                      mine
                        ? 'rounded-br-md bg-[#111114] text-white'
                        : 'rounded-bl-md bg-white text-[#0F172A] ring-1 ring-[#E2E8F0]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.body}</p>
                    <p className={`mt-1 text-[11px] ${mine ? 'text-white/55' : 'text-[#94A3B8]'}`}>{fmtFull(m.createdAt)}</p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={onReply} className="border-t border-[#EEF2F7] bg-white p-4">
            <div className="flex items-end gap-2 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-2 focus-within:border-[#CBD5E1] focus-within:bg-white">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={2}
                placeholder={ui('Write a reply…', 'Yanıt yazın…')}
                className="max-h-40 min-h-[2.75rem] flex-1 resize-y border-0 bg-transparent px-2 py-2 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
              />
              <button
                type="submit"
                disabled={sending || !reply.trim()}
                className="shrink-0 rounded-xl bg-[#111114] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {sending ? ui('Sending…', 'Gönderiliyor…') : ui('Send', 'Gönder')}
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">{ui('Messages', 'Mesajlar')}</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {ui('Questions and requests from buyers on your store page.', 'Mağaza sayfanızdaki alıcılardan gelen sorular ve talepler.')}
          </p>
        </div>
        {unreadTotal > 0 ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF7FB] px-3 py-1.5 text-xs font-semibold text-[#9d4f73] ring-1 ring-[#f3d0de]">
            <Badge count={unreadTotal} />
            {ui('unread messages', 'okunmamış mesaj')}
          </div>
        ) : null}
      </header>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="grid h-[min(70vh,720px)] min-h-[28rem] lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className={`min-h-0 ${mobileShowChat ? 'hidden lg:block' : 'block'}`}>{listPane}</div>
          <div className={`min-h-0 ${mobileShowChat ? 'block' : 'hidden lg:block'}`}>{chatPane}</div>
        </div>
      </div>
    </div>
  );
}
