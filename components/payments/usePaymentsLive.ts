'use client';

import { useEffect, useState } from 'react';
import { paymentsApi } from '@/lib/api';

/**
 * True when the API takes real payments through PayTR. Pages then hide their
 * test-card fields and show PayTR's iframe instead.
 */
export function usePaymentsLive() {
  const [live, setLive] = useState(false);
  useEffect(() => {
    let alive = true;
    paymentsApi
      .config()
      .then((c) => alive && setLive(Boolean(c.live)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return live;
}
