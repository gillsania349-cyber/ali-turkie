import demoCatalog from './demo-catalog.json';

export type DemoProduct = {
  id: string;
  /** URL slug for PDP; falls back to id for demo catalog entries */
  slug?: string;
  name: string;
  brand: string;
  cat: string;
  sub: string;
  gender?: string;
  price: number;
  old: number | null;
  rating: number;
  reviews: number;
  sold: number;
  stock: number;
  isNew?: boolean;
  colors: Array<{ key: string; imgs: string[] }>;
  sizes?: Array<string | number>;
  soldout?: Array<string | number>;
  fit?: 'true' | 'small' | 'large' | 'narrow';
  material?: string;
  heel?: string;
  desc?: string;
  bullets?: string[];
};

export type Occasion = {
  id: string;
  name: string;
  emoji: string;
  blurb: string;
  subs: string[];
  add: string[];
  drop: string[];
};

export const OCCASIONS: Occasion[] = [
  {
    id: 'everyday',
    name: 'Everyday comfort',
    emoji: '👟',
    blurb: 'Sneakers, casual shoes and slides you can wear all day.',
    subs: ['sneaker', 'gunluk', 'terlik', 'ust-giyim'],
    add: [],
    drop: ['lila-flip-flop'],
  },
  {
    id: 'office',
    name: 'Office & formal',
    emoji: '💼',
    blurb: 'Oxfords, loafers and heels that stay sharp from nine to six.',
    subs: ['klasik', 'loafer-babet', 'topuklu', 'aksesuar'],
    add: [],
    drop: [],
  },
  {
    id: 'sport',
    name: 'Sport & running',
    emoji: '🏃',
    blurb: 'Running shoes and comfortable layers for training days.',
    subs: ['spor-kosu', 'sneaker', 'ust-giyim'],
    add: [],
    drop: [],
  },
  {
    id: 'night',
    name: 'Night out',
    emoji: '✨',
    blurb: 'Heels, lipstick and a scent for the evening.',
    subs: ['topuklu', 'makyaj', 'parfum', 'elbise'],
    add: [],
    drop: [],
  },
  {
    id: 'winter',
    name: 'Winter ready',
    emoji: '❄️',
    blurb: 'Waterproof boots, tall boots and warm layers.',
    subs: ['bot', 'cizme', 'outdoor'],
    add: ['modaist-hoodie'],
    drop: [],
  },
  {
    id: 'summer',
    name: 'Summer days',
    emoji: '☀️',
    blurb: 'Sandals, flip-flops and light dresses.',
    subs: ['sandalet', 'elbise'],
    add: ['adimla-comfort-slide', 'lila-flip-flop', 'modaist-cotton-tee', 'modaist-linen-scarf'],
    drop: [],
  },
];

const BRAND_NAMES: Record<string, string> = {
  adimla: 'Adımla',
  pera: 'Pera Kundura',
  lila: 'Lila',
  kuzey: 'Kuzey Outdoor',
  nova: 'Nova Run',
  minik: 'Minik Adım',
  ada: 'Ada Beauty',
  esans: 'Esans',
  modaist: 'Moda İstanbul',
};

const COLOR_HEX: Record<string, string> = {
  siyah: '#1f1b1d',
  beyaz: '#f3f2ee',
  kahve: '#6b4428',
  taba: '#b07a45',
  bej: '#d9c7a7',
  gri: '#8d8f93',
  lacivert: '#1f2d4d',
  mavi: '#4a78b8',
  kirmizi: '#c0282d',
  bordo: '#6d1f2f',
  pembe: '#e7a1b4',
  yesil: '#4f7a4a',
  sari: '#e2b93b',
  gumus: '#c4c6ca',
  turuncu: '#e07b39',
  desenli: 'linear-gradient(135deg,#e7a1b4 0 33%,#e2b93b 33% 66%,#4a78b8 66%)',
};

const COLOR_LABELS: Record<string, string> = {
  siyah: 'Black',
  beyaz: 'White',
  kahve: 'Brown',
  taba: 'Tan',
  bej: 'Beige',
  gri: 'Grey',
  lacivert: 'Navy',
  mavi: 'Blue',
  kirmizi: 'Red',
  bordo: 'Burgundy',
  pembe: 'Pink',
  yesil: 'Green',
  sari: 'Yellow',
  gumus: 'Silver',
  turuncu: 'Orange',
  desenli: 'Print',
};

export function brandLabel(key: string) {
  return BRAND_NAMES[key] || key;
}

export function colorHex(key: string) {
  return COLOR_HEX[key] || '#ccc';
}

export function colorLabel(key: string) {
  return COLOR_LABELS[key] || key;
}

/** Autumn campaign end — matches retail HTML mock */
export const CAMPAIGN_END = '2026-11-01T23:59:00+03:00';
export const CAMPAIGN_MAX_OFF = 25;

export function imageUrl(id: string | undefined, width = 500) {
  if (!id) return `https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=${width}&q=80`;
  if (id.startsWith('http')) return id;
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;
}

export function productImage(p: DemoProduct) {
  return imageUrl(p.colors?.[0]?.imgs?.[0]);
}

export const DEMO_CATALOG = demoCatalog as DemoProduct[];

export function demoProductById(id: string): DemoProduct | undefined {
  return DEMO_CATALOG.find((p) => p.id === id);
}

export function formatTry(price: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(price);
}

function occMatch(o: Occasion, p: DemoProduct) {
  return (o.subs.includes(p.sub) || o.add.includes(p.id)) && !o.drop.includes(p.id);
}

export function productsForOccasion(occasionId: string, limit = 6): DemoProduct[] {
  const o = OCCASIONS.find((x) => x.id === occasionId);
  if (!o) return [];
  return (demoCatalog as DemoProduct[])
    .filter((p) => occMatch(o, p))
    .sort((a, b) => b.sold - a.sold)
    .slice(0, limit);
}

export const CAT_NAV: Array<{ href: string; label: string; highlight?: boolean }> = [
  { href: '/retail/products?search=footwear', label: 'Footwear' },
  { href: '/retail/products?search=sneaker', label: 'Sneakers' },
  { href: '/retail/products?search=boot', label: 'Boots' },
  { href: '/retail/products?search=heel', label: 'Heels' },
  { href: '/retail/products?search=classic', label: 'Classic' },
  { href: '/retail/products?search=sandal', label: 'Sandals' },
  { href: '/retail/products?search=outdoor', label: 'Outdoor' },
  { href: '/retail/products?search=beauty', label: 'Beauty' },
  { href: '/retail/products?search=clothing', label: 'Clothing' },
  { href: '/retail/products?search=bag', label: 'Bags' },
  { href: '/retail/products?sort=sale', label: 'Deals', highlight: true },
];
