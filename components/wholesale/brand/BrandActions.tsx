'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';
import { useUi } from '@/components/i18n/UiText';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const iconCls = 'h-[18px] w-[18px]';

type ThreadMessage = {
  id: string;
  senderRole: string;
  body: string;
  createdAt?: string | null;
};

type Thread = {
  id: string;
  brandId: string;
  subject: string;
  scope?: string;
  messages?: ThreadMessage[];
  preview?: string | null;
  lastMessageAt?: string | null;
};

function authHeaders(token: string): HeadersInit {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

function formatMsgTime(value?: string | null) {
  if (!value) return '';
  try {
    return new Date(value).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

/** Right-side contact drawer: history for signed-in buyers; guests must register to send. */
export function MessageBrandButton({
  brandId,
  brandName,
  scope = 'wholesale',
}: {
  brandId: string;
  brandName: string;
  scope?: 'wholesale' | 'retail';
}) {
  const ui = useUi();
  const router = useRouter();
  const pathname = usePathname() || `/${scope}/brands`;
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [thread, setThread] = useState<Thread | null>(null);
  const [loading, setLoading] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const loginHref = `/auth/login?redirect=${encodeURIComponent(pathname)}`;
  const signupHref = `/auth/signup?redirect=${encodeURIComponent(pathname)}`;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [thread?.messages, open, loading]);

  const loadHistory = async () => {
    const token = tokenStorage.getAccessToken();
    setAuthed(Boolean(token));
    setError('');
    if (!token) {
      setThread(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const listRes = await fetch(`${API}/brand-messages/mine`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!listRes.ok) throw new Error(ui('Could not load messages', 'Mesajlar yüklenemedi'));
      const list = (await listRes.json()) as Thread[];
      const forBrand = (Array.isArray(list) ? list : [])
        .filter((t) => String(t.brandId) === String(brandId) && (!t.scope || t.scope === scope))
        .sort((a, b) => {
          const ta = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
          const tb = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
          return tb - ta;
        });
      const latest = forBrand[0];
      if (!latest?.id) {
        setThread(null);
        return;
      }
      const detailRes = await fetch(`${API}/brand-messages/mine/${latest.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!detailRes.ok) throw new Error(ui('Could not load conversation', 'Konuşma yüklenemedi'));
      const detail = (await detailRes.json()) as Thread;
      setThread(detail);
      if (detail.subject) setSubject(detail.subject);
    } catch (err: any) {
      setError(err?.message || ui('Could not load messages', 'Mesajlar yüklenemedi'));
      setThread(null);
    } finally {
      setLoading(false);
    }
  };

  const openPanel = () => {
    setOpen(true);
    setBody('');
    void loadHistory();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const token = tokenStorage.getAccessToken();
    if (!token) {
      router.push(loginHref);
      return;
    }
    const text = body.trim();
    if (text.length < 1) return;
    setBusy(true);
    setError('');
    try {
      if (thread?.id) {
        const res = await fetch(`${API}/brand-messages/mine/${thread.id}/reply`, {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify({ body: text }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.message || ui('Could not send message', 'Mesaj gönderilemedi'));
        setThread(data as Thread);
        setBody('');
      } else {
        const subj = subject.trim() || ui(`Message for ${brandName}`, `${brandName} için mesaj`);
        if (subj.length < 3) {
          throw new Error(ui('Please add a short subject', 'Lütfen kısa bir konu yazın'));
        }
        const res = await fetch(`${API}/${scope}-brands/${encodeURIComponent(brandId)}/messages`, {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify({ subject: subj.slice(0, 160), body: text }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.message || ui('Could not send message', 'Mesaj gönderilemedi'));
        setThread(data as Thread);
        setSubject(data?.subject || subj);
        setBody('');
      }
    } catch (err: any) {
      setError(err?.message || ui('Could not send message', 'Mesaj gönderilemedi'));
    } finally {
      setBusy(false);
    }
  };

  const messages = thread?.messages || [];

  const panel =
    open && mounted
      ? createPortal(
          <div className="fixed inset-0 z-[80] flex justify-end">
            <button
              type="button"
              aria-label={ui('Close', 'Kapat')}
              className="absolute inset-0 bg-black/35"
              onClick={() => setOpen(false)}
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={ui(`Message ${brandName}`, `${brandName} markasına yazın`)}
              className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#E8EEF5] px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#94A3B8]">
                    {ui('Contact seller', 'Satıcıya yaz')}
                  </p>
                  <h3 className="truncate text-base font-bold text-[#0F172A]">{brandName}</h3>
                  {thread?.subject ? (
                    <p className="mt-0.5 truncate text-xs text-[#64748B]">{thread.subject}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-2 py-1 text-sm font-semibold text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                >
                  {ui('Close', 'Kapat')}
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC] px-4 py-4">
                {!authed ? (
                  <div className="rounded-2xl border border-[#E8EEF5] bg-white p-4 text-sm text-[#334155]">
                    <p className="font-semibold text-[#0F172A]">
                      {ui('Register to message this seller', 'Bu satıcıya yazmak için kayıt olun')}
                    </p>
                    <p className="mt-1.5 text-[#64748B]">
                      {ui(
                        'Create an account or log in to send messages and see your conversation history with this brand.',
                        'Bu markayla mesajlaşmak ve geçmişinizi görmek için hesap oluşturun veya giriş yapın.',
                      )}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        href={signupHref}
                        className="inline-flex h-9 items-center rounded-lg bg-[#111114] px-3.5 text-sm font-semibold text-white"
                      >
                        {ui('Create account', 'Hesap oluştur')}
                      </Link>
                      <Link
                        href={loginHref}
                        className="inline-flex h-9 items-center rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A]"
                      >
                        {ui('Log in', 'Giriş yap')}
                      </Link>
                    </div>
                  </div>
                ) : null}

                {authed && loading ? (
                  <p className="text-sm text-[#94A3B8]">{ui('Loading conversation…', 'Konuşma yükleniyor…')}</p>
                ) : null}

                {authed && !loading && messages.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-4 py-8 text-center text-sm text-[#64748B]">
                    {ui(
                      'No messages yet. Write below to start a conversation with this seller.',
                      'Henüz mesaj yok. Bu satıcıyla konuşmaya başlamak için aşağıya yazın.',
                    )}
                  </div>
                ) : null}

                {messages.map((m) => {
                  const mine = m.senderRole === 'customer';
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                          mine
                            ? 'rounded-br-md bg-[#111114] text-white'
                            : 'rounded-bl-md border border-[#E8EEF5] bg-white text-[#0F172A]'
                        }`}
                      >
                        <p className={`mb-1 text-[10px] font-semibold uppercase tracking-wide ${mine ? 'text-white/60' : 'text-[#94A3B8]'}`}>
                          {mine ? ui('You', 'Siz') : brandName}
                        </p>
                        <p className="whitespace-pre-wrap">{m.body}</p>
                        {m.createdAt ? (
                          <p className={`mt-1.5 text-[10px] ${mine ? 'text-white/50' : 'text-[#94A3B8]'}`}>
                            {formatMsgTime(m.createdAt)}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              <div className="border-t border-[#E8EEF5] bg-white p-3">
                {!authed ? (
                  <p className="rounded-xl bg-[#F8FAFC] px-3 py-2.5 text-center text-xs text-[#64748B]">
                    {ui('Messaging is available after you register or log in.', 'Mesajlaşmak için kayıt veya giriş gerekir.')}
                  </p>
                ) : (
                  <form onSubmit={submit} className="space-y-2">
                    {!thread?.id ? (
                      <input
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        maxLength={160}
                        placeholder={ui('Subject (first message)', 'Konu (ilk mesaj)')}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-400"
                      />
                    ) : null}
                    <div className="flex gap-2">
                      <textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        required
                        minLength={1}
                        maxLength={4000}
                        rows={2}
                        placeholder={ui('Write your message…', 'Mesajınızı yazın…')}
                        className="min-h-[44px] min-w-0 flex-1 resize-none rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-400"
                      />
                      <button
                        type="submit"
                        disabled={busy || !body.trim()}
                        className="self-end rounded-xl bg-[#111114] px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        {busy ? ui('…', '…') : ui('Send', 'Gönder')}
                      </button>
                    </div>
                    {error ? <p className="text-xs text-red-600">{error}</p> : null}
                  </form>
                )}
              </div>
            </aside>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={openPanel}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
      >
        <svg className={iconCls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8.5 8.5 0 0 1-8.5 8.5H7l-4 3V12A8.5 8.5 0 1 1 21 12Z" />
          <path d="M8 11h8M8 14.5h5" />
        </svg>
        <span className="hidden sm:inline">{ui('Contact', 'İletişim')}</span>
      </button>
      {panel}
    </>
  );
}

/** Save the store to the signed-in buyer's favourites. */
export function FavouriteStoreButton({ brandId, brandName }: { brandId: string; brandName: string }) {
  const ui = useUi();
  const router = useRouter();
  const pathname = usePathname() || '/wholesale/brands';
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    let cancelled = false;
    fetch(`${API}/wholesale/favourite-brands/${brandId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !cancelled && setOn(Boolean(d?.favourite)))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [brandId]);

  const toggle = async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      router.push(`/auth/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    const next = !on;
    setOn(next);
    setBusy(true);
    try {
      const res = await fetch(next ? `${API}/wholesale/favourite-brands` : `${API}/wholesale/favourite-brands/${brandId}`, {
        method: next ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: next ? JSON.stringify({ brandId }) : undefined,
      });
      if (!res.ok) throw new Error();
    } catch {
      setOn(!next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={on}
      title={on ? ui(`Remove ${brandName} from favourites`, `${brandName} favorilerden çıkar`) : ui(`Save ${brandName} to favourites`, `${brandName} favorilere ekle`)}
      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors ${
        on ? 'bg-[var(--gp-acc-wash,#fbf1f5)] text-[var(--gp-acc,#7a2e4a)]' : 'text-[#0F172A] hover:bg-[#F8FAFC]'
      }`}
    >
      <svg className={iconCls} viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
        <path strokeLinejoin="round" d="M12 20.5s-7.5-4.4-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.7-7.5 10.1-7.5 10.1Z" />
      </svg>
      <span className="hidden sm:inline">{on ? ui('Saved seller', 'Kaydedildi') : ui('Save seller', 'Satıcıyı kaydet')}</span>
    </button>
  );
}

/** Share the store link: native share sheet where available, otherwise a small menu. */
export function ShareStoreButton({ title }: { title: string }) {
  const ui = useUi();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const url = () => window.location.href.split('?')[0];

  const onClick = async () => {
    if (typeof navigator !== 'undefined' && navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title, url: url() });
        return;
      } catch {
        // Fall back to the menu if the sheet is dismissed or unavailable.
      }
    }
    setOpen((v) => !v);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt(ui('Copy this link', 'Bu bağlantıyı kopyalayın'), url());
    }
  };

  const enc = (v: string) => encodeURIComponent(v);
  const links = [
    { label: 'WhatsApp', href: () => `https://wa.me/?text=${enc(`${title} ${url()}`)}` },
    { label: 'X', href: () => `https://twitter.com/intent/tweet?text=${enc(title)}&url=${enc(url())}` },
    { label: 'Facebook', href: () => `https://www.facebook.com/sharer/sharer.php?u=${enc(url())}` },
    { label: 'LinkedIn', href: () => `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url())}` },
  ];

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={onClick}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
      >
        <svg className={iconCls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
        </svg>
        <span className="hidden sm:inline">{ui('Share', 'Paylaş')}</span>
      </button>
      {open ? (
        <div role="menu" className="absolute left-0 top-11 z-30 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl sm:left-auto sm:right-0">
          <button type="button" role="menuitem" onClick={copy} className="flex w-full items-center justify-between px-3.5 py-2 text-left text-sm text-[#0F172A] hover:bg-gray-50">
            {ui('Copy link', 'Bağlantıyı kopyala')}
            {copied ? <span className="text-xs font-semibold text-emerald-600">{ui('Copied', 'Kopyalandı')}</span> : null}
          </button>
          <div className="my-1 border-t border-gray-100" />
          {links.map((l) => (
            <a
              key={l.label}
              role="menuitem"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                window.open(l.href(), '_blank', 'noopener,noreferrer,width=640,height=560');
                setOpen(false);
              }}
              className="block px-3.5 py-2 text-sm text-[#0F172A] hover:bg-gray-50"
            >
              {l.label}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}
