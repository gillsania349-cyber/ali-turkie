'use client';

import { Truck, X } from 'lucide-react';
import { useLocalFlag, useT } from '@/lib/social2/hooks';

/** "We ship only within Türkiye" bar shown on Shop and Swap until the viewer closes it. */
export function ShipNotice() {
  const { t } = useT();
  const [closed, setClosed] = useLocalFlag('g-ship-tr-closed');
  if (closed) return null;
  return (
    <div className="g-ship-notice" role="note">
      <Truck size={16} />
      <span className="g-grow">{t('We ship only within Türkiye', 'Gönderim yalnız Türkiye’ye')}</span>
      <button className="g-icon-btn" aria-label={t('Close', 'Kapat')} onClick={() => setClosed(true)}>
        <X size={16} />
      </button>
    </div>
  );
}
