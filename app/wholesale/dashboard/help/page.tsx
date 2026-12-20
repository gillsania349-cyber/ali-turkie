'use client';

import PanelEmbed from '@/components/dashboard/PanelEmbed';
import HelpPage from '@/app/wholesale/help/page';

/** Help & Support, inside the Manage Wholesale Panel. */
export default function PanelHelpPage() {
  return (
    <PanelEmbed section="wholesale">
      <HelpPage />
    </PanelEmbed>
  );
}
