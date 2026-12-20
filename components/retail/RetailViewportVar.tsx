'use client';

import { useEffect } from 'react';

/**
 * Keeps `--gp-vw` on `.gp-retail` equal to the page width *without* the scrollbar.
 * Scoped to the retail root (not <html>) so it never causes a root-layout hydration mismatch.
 */
export default function RetailViewportVar() {
  useEffect(() => {
    const retail = document.querySelector('.gp-retail') as HTMLElement | null;
    if (!retail) return;

    // Clear any legacy value left on <html> from an older script version
    document.documentElement.style.removeProperty('--gp-vw');

    const sync = () => {
      retail.style.setProperty('--gp-vw', `${document.documentElement.clientWidth}px`);
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(document.documentElement);
    window.addEventListener('resize', sync);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, []);
  return null;
}
