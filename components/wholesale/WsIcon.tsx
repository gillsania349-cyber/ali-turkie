'use client';

import { useId } from 'react';

type WsIconProps = {
  name: string;
  className?: string;
};

/** Inner SVG markup as strings so React hydrates one stable HTML blob (avoids rect/path tree mismatches). */
const ICONS: Record<string, string> = {
  checkroom:
    '<path d="M8.2 6.2 4.6 8.4l2.2 2.6-.4.5V20h11.2v-8.5l-.4-.5 2.2-2.6-3.6-2.2"/><path d="M9.4 6.4a2.6 2.2 0 0 1 5.2 0"/>',
  smartphone:
    '<path d="M7 2.5h10a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z"/><path d="M11 18.5h2"/>',
  chair:
    '<path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.8V20h11V9.8"/><path d="M10 20v-5h4v5"/>',
  spa:
    '<path d="M10 11.5c0-4 1.1-7 2.4-8 1.3 1 2.4 4 2.4 8"/><path d="M8.2 11.5h7.6v8a1.4 1.4 0 0 1-1.4 1.4H9.6a1.4 1.4 0 0 1-1.4-1.4z"/><path d="M8.2 15h7.6"/>',
  sports_soccer:
    '<circle cx="12" cy="12" r="8"/><path d="m12 7.6 3.1 2.2-1.2 3.7h-3.8L8.9 9.8z"/><path d="M12 7.6V4.2M15.1 9.8 19.2 8.6M13.9 13.5l2.2 4.2M10.1 13.5 7.9 17.7M8.9 9.8 4.8 8.6"/>',
  restaurant:
    '<path d="M6 3.5v5.2M8 3.5v5.2M10 3.5v5.2"/><path d="M6 8.7h4"/><path d="M8 8.7V20.5"/><path d="M16 3.5v5.4c0 1.6 2.4 1.8 2.4 0V3.5"/><path d="M16 9.2V20.5"/>',
  menu_book:
    '<path d="M12 6.2C10.4 4.6 8.2 4 5 4v13.2c3.2 0 5.4.6 7 2.2"/><path d="M12 6.2C13.6 4.6 15.8 4 19 4v13.2c-3.2 0-5.4.6-7 2.2"/><path d="M12 6.2v13.2"/>',
  steps:
    '<path d="M4 15.2c2.2-.6 4.2-2.4 6.4-2.6 1.4-.1 2 .8 3.4 1.2 1.8.5 3.4 0 5.2-.8"/><path d="M4 15.2V18a1.4 1.4 0 0 0 1.4 1.4h13.8A1.4 1.4 0 0 0 20.6 18v-2.2"/><path d="M5.2 17.4h13.2"/><path d="M8.2 13.2 9.4 9.6h2.2"/>',
  child_care:
    '<circle cx="12" cy="9" r="3.4"/><circle cx="10.7" cy="8.6" r="0.45" fill="currentColor" stroke="none"/><circle cx="13.3" cy="8.6" r="0.45" fill="currentColor" stroke="none"/><path d="M10.8 10.2c.4.45 1.1.55 1.2.55s.8-.1 1.2-.55"/><path d="M8.2 19.8v-.6A3.8 3.8 0 0 1 12 15.4a3.8 3.8 0 0 1 3.8 3.8v.6"/><path d="M14.8 6.2c.8-.9 2-.8 2.4.2"/>',
  directions_car:
    '<path d="M4 14.5 5.5 9.2A2 2 0 0 1 7.4 8h9.2a2 2 0 0 1 1.9 1.2L20 14.5"/><path d="M3.5 14.5h17V18a1 1 0 0 1-1 1h-1.2a1 1 0 0 1-1-1v-.5H6.7V18a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1z"/><circle cx="7.2" cy="14.6" r="0.8" fill="currentColor"/><circle cx="16.8" cy="14.6" r="0.8" fill="currentColor"/>',
  pets:
    '<circle cx="7.2" cy="8.2" r="1.55"/><circle cx="12" cy="5.6" r="1.55"/><circle cx="16.8" cy="8.2" r="1.55"/><circle cx="5.8" cy="12.2" r="1.35"/><path d="M9 14.2c.7 2.8 1.8 4.4 3 4.4s2.3-1.6 3-4.4c-.9.7-1.9 1-3 1s-2.1-.3-3-1z"/>',
  work:
    '<path d="m14.2 4.2 5.2 5.2L8.8 20H3.6v-5.2z"/><path d="m12.8 5.6 5.2 5.2"/><path d="M3.6 20h5.2"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  description:
    '<path d="M7 3.5h7l4.5 4.5V20.5H7z"/><path d="M14 3.5v4.5h4.5"/><path d="M9.5 13h5M9.5 16.5h5"/>',
  verified_user:
    '<path d="M12 3 5.5 6v5.5c0 4.2 2.7 6.6 6.5 7.8 3.8-1.2 6.5-3.6 6.5-7.8V6z"/><path d="m8.8 12.2 2.2 2.2 4.2-4.4"/>',
  local_shipping:
    '<path d="M3 7.5h10.5v8H3z"/><path d="M13.5 11h3.8l2.7 2.8v1.7h-6.5"/><circle cx="7" cy="17.2" r="1.4"/><circle cx="16.6" cy="17.2" r="1.4"/>',
  headset_mic:
    '<path d="M5 13.2a7 7 0 0 1 14 0"/><path d="M3.4 12h3.4v7a1.5 1.5 0 0 1-1.5 1.5h-.4A1.5 1.5 0 0 1 3.4 19z"/><path d="M17.2 12h3.4v7a1.5 1.5 0 0 1-1.5 1.5h-.4a1.5 1.5 0 0 1-1.5-1.5z"/>',
  tune:
    '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2.1" fill="currentColor"/><circle cx="15" cy="12" r="2.1" fill="currentColor"/><circle cx="10" cy="17" r="2.1" fill="currentColor"/>',
  inventory_2:
    '<path d="m3.5 8 8.5-4 8.5 4-8.5 4z"/><path d="M3.5 8v8l8.5 4 8.5-4V8"/><path d="M12 12v8"/>',
  verified:
    '<circle cx="12" cy="12" r="8"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
  sell:
    '<path d="M12.2 3.6 20.4 11.8 11.8 20.4 3.6 12.2V3.6z"/><circle cx="8.1" cy="8.1" r="1.15" fill="currentColor" stroke="none"/><path d="M14.6 9.4 9.4 14.6"/>',
  sale:
    '<path d="M12.2 3.6 20.4 11.8 11.8 20.4 3.6 12.2V3.6z"/><circle cx="8.1" cy="8.1" r="1.15" fill="currentColor" stroke="none"/><path d="M14.6 9.4 9.4 14.6"/>',
  // Megaphone — advertise / campaign (paths only; no <rect> hydration quirks)
  campaign:
    '<path d="M4.5 9.5h3.2L12 6.2v11.6L7.7 14.5H4.5a1.5 1.5 0 0 1-1.5-1.5v-2a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M15.2 9.8c1.1.7 1.8 1.8 1.8 3.1s-.7 2.4-1.8 3.1"/><path d="M17.6 7.8c1.9 1.2 3.1 3.1 3.1 5.3s-1.2 4.1-3.1 5.3"/>',
  support_agent:
    '<circle cx="12" cy="8.2" r="2.6"/><path d="M7 19.2c.8-2.6 2.6-4 5-4s4.2 1.4 5 4"/><path d="M5 12.2a7 7 0 0 1 14 0"/><path d="M5 12.2v3.2M19 12.2v3.2"/>',
  gift:
    '<path d="M4 8h16v2.4a1.7 1.7 0 0 0 0 3.2V16H4v-2.4a1.7 1.7 0 0 0 0-3.2z"/><path d="M9.5 8v8" stroke-dasharray="1.6 1.6"/>',
  coupon:
    '<path d="M4 8h16v2.4a1.7 1.7 0 0 0 0 3.2V16H4v-2.4a1.7 1.7 0 0 0 0-3.2z"/><path d="M9.5 8v8" stroke-dasharray="1.6 1.6"/>',
  storefront:
    '<path d="M4 9.5V6h16v3.5"/><path d="M4 9.5c0 1.4 1.4 2.2 2.6 2.2S9.2 10.9 9.2 9.5c0 1.4 1.4 2.2 2.8 2.2s2.8-.8 2.8-2.2c0 1.4 1.4 2.2 2.6 2.2S20 10.9 20 9.5"/><path d="M5.2 12.2V19h13.6v-6.8"/><path d="M10 19v-3.6h4V19"/>',
  info:
    '<circle cx="12" cy="12" r="8"/><path d="M12 11v5.2"/><circle cx="12" cy="8" r="0.8" fill="currentColor" stroke="none"/>',
  cart:
    '<path d="M4 5.5h2.2l1.7 10h9.4l1.8-6.5H8"/><circle cx="10" cy="18.6" r="1.25"/><circle cx="16.6" cy="18.6" r="1.25"/>',
  grid_view:
    '<path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z"/>',
  favorite:
    '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
  payments:
    '<path d="M3 6h18v12.5H3z"/><path d="M3 10.2h18M7 15h3"/>',
  swap: '<path d="M4 8h13l-3.5-3.5"/><path d="M20 16H7l3.5 3.5"/>',
  default:
    '<path d="M4 10h16v9.5H4z"/><path d="M4 13.5h16M12 10v9.5"/><path d="M12 10c-1.6-3.2-5-2.6-4.2.1"/><path d="M12 10c1.6-3.2 5-2.6 4.2.1"/>',
};

export default function WsIcon({ name, className }: WsIconProps) {
  const reactId = useId();
  const markup = ICONS[name] || ICONS.default;

  return (
    <svg
      key={`${name}-${reactId}`}
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
