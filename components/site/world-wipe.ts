'use client';

import type { World } from './site-chrome';

/** World colours from the v4.15 design. */
export const WORLD_COLOUR: Record<World, string> = { t: '#3B3F46', p: '#C9382D', s: '#16936D' };

const WORLD_PATH: Record<World, string> = { t: '/wholesale', p: '/retail', s: '/social' };

const STYLE_ID = 'gps-wipe-style';
const CSS = `
.gps-wipe{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;color:#fff;pointer-events:auto}
.gps-wipe-in{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:0 20px;animation:gps-wipe-fade .45s .18s both}
.gps-wipe-in span{width:84px;height:84px;border-radius:50%;border:2px solid rgba(255,255,255,.5);display:grid;place-items:center}
.gps-wipe-in span svg{width:44px;height:44px;stroke-width:1.6}
.gps-wipe-in b{font-family:var(--gps-font-tight),"Inter Tight",Inter,system-ui,sans-serif;font-size:60px;line-height:1;font-weight:800;letter-spacing:-0.035em}
.gps-wipe-in small{font-family:var(--gps-font),Inter,system-ui,sans-serif;font-size:16px;opacity:.85}
@media (max-width:860px){.gps-wipe-in b{font-size:40px}.gps-wipe-in span{width:68px;height:68px}.gps-wipe-in span svg{width:34px;height:34px}.gps-wipe-in small{font-size:14px}}
@keyframes gps-wipe-fade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
`;

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

let busy = false;
const WIPE_OFF = true;

/**
 * The prototype's world change: the chosen world's colour opens as a circle from
 * where you clicked until it fills the screen, with the world's icon, name and
 * line in the middle; the next page loads underneath and the colour fades away.
 *
 * The overlay is a plain element on <body>, so it stays while the route (and the
 * section layout) changes. Returns false when the animation is skipped (reduced
 * motion, or already running) so the caller can navigate normally.
 */
export function playWorldWipe(opts: {
  world: World;
  from: HTMLElement;
  name?: string;
  sub?: string;
  iconSvg?: string;
  navigate: () => void;
  href?: string;
}) {
  // World-change animation turned off: callers navigate normally.
  if (WIPE_OFF || typeof window === 'undefined' || busy) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  busy = true;
  ensureStyle();

  // Name, line and icon default to the header's world bar for that world.
  const tab = document.querySelector<HTMLElement>(`.gps-wt[data-w="${opts.world}"]`);
  const name = opts.name ?? tab?.querySelector('.gps-wt-tx b')?.textContent ?? '';
  const sub = opts.sub ?? tab?.querySelector('.gps-wt-tx small')?.textContent ?? '';
  const iconSvg = opts.iconSvg ?? tab?.querySelector('.gps-wt-ic svg')?.outerHTML;

  const r = opts.from.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const R = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)));

  const w = document.createElement('div');
  w.className = 'gps-wipe';
  w.setAttribute('aria-hidden', 'true');
  w.style.background = WORLD_COLOUR[opts.world];
  w.style.clipPath = `circle(0px at ${x}px ${y}px)`;
  const inner = document.createElement('div');
  inner.className = 'gps-wipe-in';
  const ic = document.createElement('span');
  if (iconSvg) ic.innerHTML = iconSvg;
  const b = document.createElement('b');
  b.textContent = name;
  const small = document.createElement('small');
  small.textContent = sub;
  inner.append(ic, b, small);
  w.appendChild(inner);
  document.body.appendChild(w);

  void w.offsetWidth;
  w.style.transition = 'clip-path .6s cubic-bezier(.65,0,.35,1)';
  w.style.clipPath = `circle(${R}px at ${x}px ${y}px)`;

  const target = (opts.href || WORLD_PATH[opts.world]).split(/[?#]/)[0];
  const finish = () => {
    w.style.transition = 'opacity .45s ease';
    w.style.opacity = '0';
    window.setTimeout(() => {
      w.remove();
      busy = false;
    }, 460);
  };

  window.setTimeout(() => {
    opts.navigate();
    // Fade once the new page is there (or after a safety timeout on a slow load).
    const started = Date.now();
    const wait = () => {
      const arrived = window.location.pathname === target || window.location.pathname.startsWith(`${target}/`);
      if (arrived || Date.now() - started > 4000) window.setTimeout(finish, 380);
      else window.setTimeout(wait, 60);
    };
    wait();
  }, 620);
  return true;
}
