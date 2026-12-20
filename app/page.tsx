'use client';

import SiteHeaderShell from '@/components/site/SiteHeaderShell';
import BridgeHome from '@/components/site/BridgeHome';

/** The bridge page: the shared header and footer, with no world selected. */
export default function Home() {
  return (
    <SiteHeaderShell world={null} full>
      <BridgeHome />
    </SiteHeaderShell>
  );
}
