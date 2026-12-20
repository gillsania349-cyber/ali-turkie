import { DEMO_CATALOG, type DemoProduct } from './occasions';

export type DemoBrand = {
  key: string;
  name: string;
  mark: string;
  /** Store tagline, shown before the shipping notes */
  blurb: string;
  since: number;
  location: string;
  followers: number;
  shipping: string;
  cover: string;
  about: string;
};

const SNEAKER_WALL = 'photo-1552346154-21d32810aba3';

/** Storefront details for the catalogue brands (keys match DemoProduct.brand). */
export const DEMO_BRANDS: DemoBrand[] = [
  {
    key: 'pera',
    name: 'Pera Kundura',
    mark: 'PK',
    blurb: 'Classic leather shoes & bags since 1978',
    since: 1978,
    location: 'İstanbul, Gedikpaşa',
    followers: 24100,
    shipping: 'Ships the same business day (orders before 16:00)',
    cover: SNEAKER_WALL,
    about:
      'A family workshop in Gedikpaşa making Goodyear-welted oxfords, loafers and leather bags for three generations. Every pair is lasted and finished by hand in İstanbul.',
  },
  {
    key: 'adimla',
    name: 'Adımla',
    mark: 'A',
    blurb: 'Sneakers & everyday shoes',
    since: 2016,
    location: 'İstanbul, Gedikpaşa',
    followers: 31800,
    shipping: 'Ships the same business day (orders before 16:00)',
    cover: SNEAKER_WALL,
    about:
      'Comfort-first sneakers and everyday shoes designed in İstanbul. Adımla focuses on cushioned midsoles, breathable uppers and honest prices.',
  },
  {
    key: 'lila',
    name: 'Lila',
    mark: 'L',
    blurb: "Women's heels, flats & boots",
    since: 2009,
    location: 'İstanbul, Nişantaşı',
    followers: 27400,
    shipping: 'Ships the same business day (orders before 16:00)',
    cover: 'photo-1535043934128-cf0b28d52f95',
    about:
      "Women's heels, ballet flats and boots made in small batches. Lila pairs modern shapes with padded insoles so you can wear them all day.",
  },
  {
    key: 'kuzey',
    name: 'Kuzey Outdoor',
    mark: 'KO',
    blurb: 'Boots & hiking footwear',
    since: 2004,
    location: 'İstanbul, Gedikpaşa',
    followers: 15200,
    shipping: 'Ships the same business day (orders before 16:00)',
    cover: 'photo-1534233650908-b471f2350922',
    about:
      'Waterproof boots and hiking shoes built for Anatolian winters and mountain trails, with grippy rubber outsoles and full-grain leather.',
  },
  {
    key: 'nova',
    name: 'Nova Run',
    mark: 'NR',
    blurb: 'Running & training',
    since: 2018,
    location: 'İstanbul, Kadıköy',
    followers: 9800,
    shipping: 'Ships the same business day (orders before 16:00)',
    cover: 'photo-1562183241-b937e95585b6',
    about: 'Lightweight running and training shoes tuned for city roads, gym sessions and weekend races.',
  },
  {
    key: 'minik',
    name: 'Minik Adım',
    mark: 'MA',
    blurb: "Kids' shoes",
    since: 2012,
    location: 'İstanbul, Gedikpaşa',
    followers: 11300,
    shipping: 'Ships the same business day (orders before 16:00)',
    cover: SNEAKER_WALL,
    about: "Flexible, easy-on shoes for growing feet, with wide toe boxes and velcro straps kids can manage themselves.",
  },
  {
    key: 'ada',
    name: 'Ada Beauty',
    mark: 'AB',
    blurb: 'Makeup & skincare',
    since: 2015,
    location: 'İstanbul, Nişantaşı',
    followers: 21600,
    shipping: 'Ships the same business day (orders before 16:00)',
    cover: 'photo-1586495777744-4413f21062fa',
    about: 'Vegan makeup and skincare formulated and filled in Türkiye, with shades made for Mediterranean skin tones.',
  },
  {
    key: 'esans',
    name: 'Esans',
    mark: 'E',
    blurb: 'Fragrance',
    since: 2010,
    location: 'İstanbul, Nişantaşı',
    followers: 15600,
    shipping: 'Ships the same business day (orders before 16:00)',
    cover: 'photo-1458538977777-0549b2370168',
    about: 'Eau de parfums inspired by İstanbul — Bosphorus air, spice bazaars and rose gardens — blended in small batches.',
  },
  {
    key: 'modaist',
    name: 'Moda İstanbul',
    mark: 'Mİ',
    blurb: 'Everyday clothing',
    since: 2013,
    location: 'İstanbul, Moda',
    followers: 18900,
    shipping: 'Ships the same business day (orders before 16:00)',
    cover: 'photo-1581655353564-df123a1eb820',
    about: 'Everyday basics, denim, dresses and leather bags cut from Turkish cotton and linen.',
  },
];

export function demoBrandByKey(key: string) {
  return DEMO_BRANDS.find((b) => b.key === key);
}

export function brandProducts(key: string): DemoProduct[] {
  return DEMO_CATALOG.filter((p) => p.brand === key);
}

export function brandRating(key: string) {
  const products = brandProducts(key);
  if (!products.length) return 0;
  return products.reduce((sum, p) => sum + p.rating, 0) / products.length;
}
