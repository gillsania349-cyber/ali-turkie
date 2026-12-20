'use client';

import type { ReactNode } from 'react';
import SellerShell from '@/components/dashboard/SellerShell';
import { PanelEmbedContext } from '@/components/dashboard/panel-embed-context';

/** Shows a shop page inside the seller panel (panel sidebar, no shop header/footer). */
export default function PanelEmbed({ section, children }: { section: 'wholesale' | 'retail'; children: ReactNode }) {
  return (
    <SellerShell section={section}>
      <PanelEmbedContext.Provider value={true}>
        <div className="ws-panel-embed">{children}</div>
      </PanelEmbedContext.Provider>
    </SellerShell>
  );
}
