'use client';

import PanelEmbed from '@/components/dashboard/PanelEmbed';
import TrackOrderPage from '@/app/wholesale/track-order/page';

/** Track an order, inside the Manage Wholesale Panel. */
export default function PanelTrackOrderPage() {
  return (
    <PanelEmbed section="wholesale">
      <TrackOrderPage />
    </PanelEmbed>
  );
}
