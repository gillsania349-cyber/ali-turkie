'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { subscribeCartToast } from '@/lib/retail/cart-toast';

export default function CartToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    const unsub = subscribeCartToast((message) => {
      if (hideTimer) clearTimeout(hideTimer);
      setMsg(message);
      hideTimer = setTimeout(() => setMsg(null), 2800);
    });
    return () => {
      unsub();
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  if (!mounted || !msg) return null;

  return createPortal(
    <div className="gp-cart-toast" role="status" aria-live="polite">
      {msg}
    </div>,
    document.body,
  );
}
