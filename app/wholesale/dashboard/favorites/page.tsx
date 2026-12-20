'use client';

import PanelEmbed from '@/components/dashboard/PanelEmbed';
import FavoritesPage from '@/app/wholesale/favorites/page';

/** Favorites, inside the Manage Wholesale Panel. */
export default function PanelFavoritesPage() {
  return (
    <PanelEmbed section="wholesale">
      <FavoritesPage />
    </PanelEmbed>
  );
}
