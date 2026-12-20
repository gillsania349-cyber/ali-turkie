export type AdMethod = 'featured' | 'external';
export type AdScope = 'wholesale' | 'retail';

export type AdPackage = {
  id: string;
  method: AdMethod;
  name: string;
  nameTr: string;
  description: string;
  descriptionTr: string;
  durationDays: number;
  priceTry: number;
  placements: string[];
  channels?: string[];
};

/** Packages sellers buy on our platform (Phase 1 catalog). */
export const AD_PACKAGES: AdPackage[] = [
  {
    id: 'feat-home-3',
    method: 'featured',
    name: 'Homepage highlight — 3 days',
    nameTr: 'Ana sayfa öne çıkarma — 3 gün',
    description: 'Featured homepage strip for your brand or product — 3 days.',
    descriptionTr: 'Markanız veya ürününüz için ana sayfa Öne çıkan şeridi — 3 gün.',
    durationDays: 3,
    priceTry: 1490,
    placements: ['homepage', 'search_boost'],
  },
  {
    id: 'feat-category-7',
    method: 'featured',
    name: 'Category top — 7 days',
    nameTr: 'Kategori üstü — 7 gün',
    description: 'Pin your brand or product near the top of category browse for a week.',
    descriptionTr: 'Markanızı veya ürününüzü bir hafta kategori gezintisinin üstüne sabitleyin.',
    durationDays: 7,
    priceTry: 2990,
    placements: ['category_top', 'search_boost'],
  },
  {
    id: 'feat-feed-30',
    method: 'featured',
    name: 'Feed boost — 30 days',
    nameTr: 'Akış güçlendirme — 30 gün',
    description: 'Longer featured visibility across browse and social shop surfaces.',
    descriptionTr: 'Gezinme ve sosyal mağaza yüzeylerinde uzun süreli öne çıkarma.',
    durationDays: 30,
    priceTry: 7990,
    placements: ['homepage', 'category_top', 'feed_boost', 'search_boost'],
  },
  {
    id: 'ext-meta-7',
    method: 'external',
    name: 'Instagram + Facebook starter — 7 days',
    nameTr: 'Instagram + Facebook başlangıç — 7 gün',
    description: 'We run Meta ads to your brand or product page. Includes management fee.',
    descriptionTr: 'Marka veya ürün sayfanız için Meta reklamları yönetiriz. Yönetim ücreti dahil.',
    durationDays: 7,
    priceTry: 4990,
    placements: ['product_landing'],
    channels: ['instagram', 'facebook'],
  },
  {
    id: 'ext-google-yt-14',
    method: 'external',
    name: 'Google Search + YouTube — 14 days',
    nameTr: 'Google Arama + YouTube — 14 gün',
    description: 'Search and YouTube campaigns managed by us, traffic to your listing.',
    descriptionTr: 'Bizim yönettiğimiz arama ve YouTube kampanyaları, trafiği listenize getirir.',
    durationDays: 14,
    priceTry: 8990,
    placements: ['product_landing'],
    channels: ['google', 'youtube'],
  },
  {
    id: 'ext-multi-30',
    method: 'external',
    name: 'Multi-channel pack — 30 days',
    nameTr: 'Çok kanallı paket — 30 gün',
    description: 'Google, YouTube, Instagram and Facebook in one managed package.',
    descriptionTr: 'Tek yönetilen pakette Google, YouTube, Instagram ve Facebook.',
    durationDays: 30,
    priceTry: 18990,
    placements: ['product_landing'],
    channels: ['google', 'youtube', 'instagram', 'facebook'],
  },
];

export function getAdPackage(id: string): AdPackage | undefined {
  return AD_PACKAGES.find((p) => p.id === id);
}

export function moneyTry(n: number, locale: 'en' | 'tr' = 'en') {
  return new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(n);
}
