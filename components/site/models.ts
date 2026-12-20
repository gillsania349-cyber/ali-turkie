import type { World } from './site-chrome';

/**
 * Sample models of the bridge page (v4.15 design): illustrative prices and photos.
 * Each model has a sample product page in every world.
 */
export const U = (id: string, w: number, h?: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=72`;

export const IMG = {
  lfSiyah: '1760616172899-0681b97a2de3',
  lfKahve: '1616406432452-07bc5938759d',
  snk2: '1544441892-794166f1e3be',
  snk3: '1722489291778-cb2a414d6ee0',
  bot1: '1605733160314-4fc7dac4bb16',
  bot3: '1615420733091-6b320329987b',
  cKahve: '1598532163257-ae3c6b2524b6',
  cSiyah: '1614179689702-355944cd0918',
  mBomber: '1591047139829-d91aecb6caea',
  elCicek: '1544586947-3e09d1a036f1',
  eGri: '1556821840-3a63f95609a7',
  tBeyaz: '1622290291468-a28f7a7dc6a8',
  tKatli: '1562157873-818bc0726f68',
  bot2: '1638609348722-aa2a3a67db26',
  mKot: '1611312449408-fcece27cdbb7',
  mDeriYatak: '1727515546577-f7d82a47b51d',
  lfPenny: '1576792741377-eb0f4f6d1a47',
  cBeyaz: '1682745230951-8a5aa9a474a0',
  depoRaf: '1587293852726-70cdb56c2866',
  butik: '1441984904996-e0b6ba687e04',
  askiElde: '1520006403909-838d6b92c22e',
} as const;

export type Cat = 'loafer' | 'sneaker' | 'bot' | 'canta' | 'mont' | 'elbise' | 'esofman' | 'tisort';

/** [wholesale pack price, pack TR, pack EN, options] · [retail from, stores] · [second-hand from, listings] */
export const PRICES: Record<Cat, { t: [number, string, string, number]; p: [number, number]; s: [number, number]; shoe?: boolean; q: string }> = {
  loafer: { t: [1140, '6’lı seri', '6-piece series', 14], p: [549, 32], s: [250, 9], shoe: true, q: 'loafer' },
  sneaker: { t: [1320, '6’lı seri', '6-piece series', 27], p: [649, 58], s: [300, 22], shoe: true, q: 'sneaker' },
  bot: { t: [2280, '6’lı seri', '6-piece series', 21], p: [899, 18], s: [400, 5], shoe: true, q: 'bot' },
  canta: { t: [1560, '12’li paket', '12-piece pack', 33], p: [449, 96], s: [200, 31], q: 'çanta' },
  mont: { t: [3900, '6’lı paket', '6-piece pack', 9], p: [1299, 40], s: [650, 23], q: 'ceket' },
  elbise: { t: [2100, '6’lı seri', '6-piece series', 19], p: [749, 73], s: [320, 26], q: 'elbise' },
  esofman: { t: [1680, '12’li paket', '12-piece pack', 11], p: [329, 27], s: [150, 14], q: 'sweatshirt' },
  tisort: { t: [1080, '12’li paket', '12-piece pack', 45], p: [199, 120], s: [90, 38], q: 'tişört' },
};

export const MODELS: Array<{ cat: Cat; chip: [string, string]; slug: string; name: [string, string]; img: string }> = [
  { cat: 'loafer', chip: ['Loafer', 'Loafer'], slug: 'leather-loafer', name: ['Genuine leather loafer', 'Hakiki deri loafer'], img: IMG.lfSiyah },
  { cat: 'sneaker', chip: ['Sneaker', 'Sneaker'], slug: 'white-sneaker', name: ['White leather sneaker', 'Beyaz deri sneaker'], img: IMG.snk2 },
  { cat: 'bot', chip: ['Boots', 'Bot'], slug: 'winter-boots', name: ['Genuine leather winter boots', 'Hakiki deri kışlık bot'], img: IMG.bot3 },
  { cat: 'canta', chip: ['Bag', 'Çanta'], slug: 'leather-handbag', name: ['Leather handbag', 'Deri el çantası'], img: IMG.cKahve },
];

export const GRID: Array<{ cat: Cat; slug: string; name: [string, string]; img: string }> = [
  { cat: 'loafer', slug: 'brown-loafer', name: ['Brown leather loafer', 'Kahverengi deri loafer'], img: IMG.lfKahve },
  { cat: 'sneaker', slug: 'green-sneaker', name: ['Green-striped sneaker', 'Yeşil şeritli sneaker'], img: IMG.snk3 },
  { cat: 'bot', slug: 'brown-boots', name: ['Brown leather boots', 'Kahverengi deri bot'], img: IMG.bot1 },
  { cat: 'canta', slug: 'black-bag', name: ['Black shoulder bag', 'Siyah omuz çantası'], img: IMG.cSiyah },
  { cat: 'mont', slug: 'bomber-jacket', name: ['Brown bomber jacket', 'Kahverengi bomber ceket'], img: IMG.mBomber },
  { cat: 'elbise', slug: 'floral-dress', name: ['Floral strappy dress', 'Çiçek desenli askılı elbise'], img: IMG.elCicek },
  { cat: 'esofman', slug: 'grey-sweatshirt', name: ['Grey hooded sweatshirt', 'Gri kapüşonlu sweatshirt'], img: IMG.eGri },
  { cat: 'tisort', slug: 'basic-tshirt', name: ['White basic T-shirt', 'Beyaz basic tişört'], img: IMG.tBeyaz },
];

export const W: World[] = ['t', 'p', 's'];

export const tl = (n: number) => `₺${Math.round(n).toLocaleString('tr-TR')}`;

export function searchHref(w: World, q: string) {
  const enc = encodeURIComponent(q);
  if (w === 's') return `/social/explore?q=${enc}`;
  if (w === 'p') return `/retail/products?search=${enc}`;
  return `/wholesale/products?search=${enc}`;
}


/** A model's sample product page in one world. */
export function modelHref(w: World, slug: string) {
  return `${w === 't' ? '/wholesale' : w === 'p' ? '/retail' : '/social'}/models/${slug}`;
}

export const ALL_MODELS = [...MODELS, ...GRID];
