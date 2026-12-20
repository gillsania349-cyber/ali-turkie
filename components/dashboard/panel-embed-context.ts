'use client';

import { createContext, useContext } from 'react';

/**
 * True when a shop page (orders, favourites, help…) is shown inside the seller panel.
 * The shop header and footer hide themselves, so the page sits in the panel's own layout.
 */
export const PanelEmbedContext = createContext(false);

export function useInPanel() {
  return useContext(PanelEmbedContext);
}
