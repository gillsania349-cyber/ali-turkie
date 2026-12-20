'use client';

import PanelEmbed from '@/components/dashboard/PanelEmbed';
import MyOrdersPage from '@/app/wholesale/orders/page';

/** My orders, inside the Manage Wholesale Panel. */
export default function PanelMyOrdersPage() {
  return (
    <PanelEmbed section="wholesale">
      <MyOrdersPage />
    </PanelEmbed>
  );
}
