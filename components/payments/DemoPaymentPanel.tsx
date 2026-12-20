'use client';

import { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

/**
 * Test-card step used while no payment gateway is configured. Nothing is
 * charged and no card data leaves the browser: "Pay" only marks the already
 * created order as paid.
 */
export default function DemoPaymentPanel({
  scope,
  orderId,
  orderNumber,
  amount,
  onPaid,
  onBack,
}: {
  scope: 'wholesale' | 'retail';
  orderId: string;
  orderNumber?: string;
  amount: number;
  onPaid: (orderNumber?: string) => void;
  onBack?: () => void;
}) {
  const [name, setName] = useState('TEST BUYER');
  const [card, setCard] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/30');
  const [cvc, setCvc] = useState('123');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (card.replace(/\D/g, '').length < 15 || !/^\d{2}\/\d{2}$/.test(expiry) || cvc.length < 3) {
      setError('Check the card number, expiry (MM/YY) and CVC.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${API}/payments/demo/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope, orderId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Payment could not be completed.');
      onPaid(data.orderNumber || orderNumber);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Payment could not be completed.';
      if (msg === 'Failed to fetch' || msg.includes('NetworkError') || msg.includes('fetch')) {
        setError(
          'Could not reach the API. Keep the backend running (http://localhost:5000), then try Pay again. Dummy orders only work while the server is up.',
        );
      } else {
        setError(msg);
      }
      setBusy(false);
    }
  };

  const field =
    'w-full h-11 rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10';

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 space-y-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <p>
          <b>Dummy / test checkout.</b> You can place dummy orders here — no real card is charged and
          the payment gateway is not connected yet.
        </p>
        <ul className="list-disc space-y-1 pl-4 text-amber-800">
          <li>Use the pre-filled test card (4242…) or any 16-digit number for testing.</li>
          <li>
            Press <b>Pay</b> to confirm: the order stays in our system and is marked <b>paid</b>.
          </li>
          <li>Sellers see it under My Orders; admins can review it in the admin panel.</li>
          <li>Nothing is billed to a bank or card network.</li>
        </ul>
      </div>

      <form
        onSubmit={pay}
        className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
        noValidate
      >
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-[#0F172A]">Card payment</h2>
          {orderNumber ? (
            <span className="font-mono text-xs text-[#64748B]">#{orderNumber}</span>
          ) : null}
        </div>
        <p className="text-xs text-[#64748B]">
          Scope: <span className="font-medium text-[#0F172A]">{scope}</span> · demo confirm only
        </p>

        <div className="rounded-2xl bg-gradient-to-br from-[#1f2937] to-[#0b0b0f] p-5 text-white shadow-lg">
          <div className="mb-8 flex items-center justify-between">
            <span className="h-7 w-10 rounded-md bg-gradient-to-br from-amber-200 to-amber-400" />
            <span className="text-xs font-semibold tracking-widest text-white/70">TEST</span>
          </div>
          <p className="font-mono text-lg tracking-[0.15em]">{card || '•••• •••• •••• ••••'}</p>
          <div className="mt-4 flex justify-between text-xs uppercase text-white/70">
            <span>{name || 'Card holder'}</span>
            <span>{expiry || 'MM/YY'}</span>
          </div>
        </div>

        <label className="block text-sm font-medium text-[#0F172A]">
          Name on card
          <input
            className={`${field} mt-1`}
            value={name}
            onChange={(e) => setName(e.target.value.toUpperCase())}
            autoComplete="off"
          />
        </label>
        <label className="block text-sm font-medium text-[#0F172A]">
          Card number
          <input
            className={`${field} mt-1 font-mono`}
            inputMode="numeric"
            value={card}
            onChange={(e) =>
              setCard(
                e.target.value
                  .replace(/\D/g, '')
                  .slice(0, 16)
                  .replace(/(.{4})/g, '$1 ')
                  .trim(),
              )
            }
            autoComplete="off"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-[#0F172A]">
            Expiry
            <input
              className={`${field} mt-1`}
              inputMode="numeric"
              placeholder="MM/YY"
              value={expiry}
              onChange={(e) => {
                const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
              }}
              autoComplete="off"
            />
          </label>
          <label className="block text-sm font-medium text-[#0F172A]">
            CVC
            <input
              className={`${field} mt-1`}
              inputMode="numeric"
              value={cvc}
              onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
              autoComplete="off"
            />
          </label>
        </div>

        {error ? (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] text-sm font-bold text-white transition-colors hover:bg-black disabled:opacity-60"
        >
          {busy
            ? 'Processing…'
            : `Pay ${new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount)} (dummy)`}
        </button>
        {onBack ? (
          <button type="button" onClick={onBack} className="w-full text-sm text-[#64748B] underline">
            ← Edit details
          </button>
        ) : null}
      </form>
    </div>
  );
}
