export type Loc = 'en' | 'tr';

export function money(value: number | null | undefined, locale: Loc, opts: { cents?: boolean } = {}) {
  const n = Number(value || 0);
  const hasCents = opts.cents ?? Math.round(n * 100) % 100 !== 0;
  const s = n.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  });
  return `₺${s}`;
}

export function compact(value: number, locale: Loc) {
  const n = Number(value || 0);
  if (n < 1000) return String(n);
  const v = n >= 1_000_000 ? n / 1_000_000 : n / 1000;
  const unit = n >= 1_000_000 ? (locale === 'tr' ? 'M' : 'M') : locale === 'tr' ? 'B' : 'K';
  return `${v.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: 1 })}${unit}`;
}

export function rating(value: number, locale: Loc) {
  return Number(value || 0).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function ago(date: string | Date | null | undefined, locale: Loc) {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  const s = Math.max(1, Math.round((Date.now() - d.getTime()) / 1000));
  const tr = locale === 'tr';
  if (s < 60) return tr ? 'şimdi' : 'now';
  const m = Math.round(s / 60);
  if (m < 60) return tr ? `${m} dk` : `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return tr ? `${h} sa` : `${h}h`;
  const day = Math.round(h / 24);
  if (day < 7) return tr ? `${day} g` : `${day}d`;
  const w = Math.round(day / 7);
  if (day < 60) return tr ? `${w} hf` : `${w}w`;
  return d.toLocaleDateString(tr ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short' });
}

export function dateLabel(date: string | Date | null | undefined, locale: Loc, withTime = false) {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function timeLabel(date: string | Date, locale: Loc) {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString(locale === 'tr' ? 'tr-TR' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
}

/** "Bugün 18:00", "Yarın 12:00", "Cum 26 Eki 19:00". */
export function whenLabel(date: string | Date | null | undefined, locale: Loc) {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const t = timeLabel(d, locale);
  if (same(d, today)) return `${locale === 'tr' ? 'Bugün' : 'Today'} ${t}`;
  if (same(d, tomorrow)) return `${locale === 'tr' ? 'Yarın' : 'Tomorrow'} ${t}`;
  return `${dateLabel(d, locale)} ${t}`;
}

export function replyLabel(minutes: number | null | undefined, locale: Loc) {
  if (!minutes) return null;
  if (minutes < 60) return locale === 'tr' ? `genelde ${minutes} dk içinde yanıtlar` : `usually replies within ${minutes} min`;
  const h = Math.round(minutes / 60);
  return locale === 'tr' ? `genelde ${h} saat içinde yanıtlar` : `usually replies within ${h} h`;
}

export function placeLabel(
  place: { district: string | null; city: string; km: number | null; other_side: boolean; same_city: boolean } | null | undefined,
  locale: Loc,
) {
  if (!place) return null;
  const parts: string[] = [];
  if (place.district) parts.push(place.district);
  if (place.km != null) parts.push(`~${place.km} km`);
  if (place.other_side) parts.push(locale === 'tr' ? 'karşı yaka' : 'other side');
  if (!place.km && !place.district) parts.push(place.city);
  return parts.join(' · ');
}

const CONDITION_EN: Record<string, string> = {
  'Yeni, etiketli': 'New with tags',
  'Çok iyi': 'Very good',
  İyi: 'Good',
  Kullanılmış: 'Used',
};
const CATEGORY_EN: Record<string, string> = {
  Giyim: 'Clothing',
  Ayakkabı: 'Shoes',
  Çanta: 'Bags',
  Aksesuar: 'Accessories',
  Teknoloji: 'Tech',
  'Ev & Yaşam': 'Home & living',
  Hobi: 'Hobby',
  Bisiklet: 'Bicycles',
  Motosiklet: 'Motorbikes',
};
const GENDER_EN: Record<string, string> = { Kadın: 'Women', Erkek: 'Men', Unisex: 'Unisex', Çocuk: 'Kids' };
const TYPE_EN: Record<string, string> = {
  'Üst giyim': 'Tops', 'Dış giyim': 'Outerwear', 'Alt giyim': 'Bottoms', 'Elbise & tulum': 'Dresses & jumpsuits', Takım: 'Suits', Eşofman: 'Tracksuits',
  'Mayo & bikini': 'Swimwear', 'Tişört & atlet': 'T-shirts & tanks', 'Gömlek & bluz': 'Shirts & blouses', 'Sweatshirt & hoodie': 'Sweatshirts & hoodies',
  'Kazak & Hırka': 'Knitwear', Ceket: 'Jackets', 'Mont & Kaban': 'Coats', Trençkot: 'Trench coats', Blazer: 'Blazers', Yelek: 'Vests', Jean: 'Jeans',
  Pantolon: 'Trousers', Şort: 'Shorts', Etek: 'Skirts', Elbise: 'Dresses', Tulum: 'Jumpsuits', 'Spor ayakkabı': 'Sports shoes', Sneaker: 'Sneakers',
  'Koşu ayakkabısı': 'Running shoes', 'Basketbol ayakkabısı': 'Basketball shoes', 'Outdoor & yürüyüş': 'Outdoor & hiking', 'Bot & çizme': 'Boots',
  Bot: 'Ankle boots', Çizme: 'Tall boots', Topuklu: 'Heels', 'Düz ayakkabı': 'Flats', 'Loafer & makosen': 'Loafers', 'Klasik ayakkabı': 'Dress shoes',
  Babet: 'Ballet flats', Espadril: 'Espadrilles', 'Sandalet & terlik': 'Sandals & slides', Sandalet: 'Sandals', Terlik: 'Slides',
  'Omuz çantası': 'Shoulder bags', 'Sırt çantası': 'Backpacks', 'Bel çantası': 'Belt bags', 'El çantası': 'Handbags', Cüzdan: 'Wallets', Gözlük: 'Sunglasses',
  Saat: 'Watches', Takı: 'Jewellery', Şapka: 'Hats', Kemer: 'Belts', 'Atkı & şal': 'Scarves', Telefon: 'Phones', Kulaklık: 'Headphones',
  Bilgisayar: 'Computers', Tablet: 'Tablets', 'Akıllı saat': 'Smartwatches', 'Oyun konsolu': 'Consoles', Kamera: 'Cameras', Mobilya: 'Furniture',
  Dekorasyon: 'Decor', Mutfak: 'Kitchen', Aydınlatma: 'Lighting', Kitap: 'Books', 'Müzik aleti': 'Instruments', 'Spor ekipmanı': 'Sports gear',
  Kamp: 'Camping', Koleksiyon: 'Collectibles', 'Şehir bisikleti': 'City bikes', 'Dağ bisikleti': 'Mountain bikes', 'Yol bisikleti': 'Road bikes',
  'Çocuk bisikleti': 'Kids’ bikes', Scooter: 'Scooters', Naked: 'Naked bikes', Touring: 'Touring', 'Kask & ekipman': 'Helmets & gear',
};
const COLOR_EN: Record<string, string> = {
  Siyah: 'Black', Beyaz: 'White', Mavi: 'Blue', Kırmızı: 'Red', Yeşil: 'Green', Gri: 'Grey', Pembe: 'Pink', Kahverengi: 'Brown', Bej: 'Beige',
  Camel: 'Camel', Altın: 'Gold', Krem: 'Cream', Lacivert: 'Navy', Mor: 'Purple', Sarı: 'Yellow', Turuncu: 'Orange',
};

export const tCondition = (v: string | null | undefined, l: Loc) => (v ? (l === 'en' ? CONDITION_EN[v] || v : v) : '');
export const tCategory = (v: string | null | undefined, l: Loc) => (v ? (l === 'en' ? CATEGORY_EN[v] || v : v) : '');
export const tGender = (v: string | null | undefined, l: Loc) => (v ? (l === 'en' ? GENDER_EN[v] || v : v) : '');
export const tType = (v: string | null | undefined, l: Loc) => (v ? (l === 'en' ? TYPE_EN[v] || v : v) : '');
export const tColor = (v: string | null | undefined, l: Loc) => (v ? (l === 'en' ? COLOR_EN[v] || v : v) : '');

export function initials(name?: string | null) {
  return (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0))
    .slice(0, 2)
    .join('')
    .toLocaleUpperCase('tr-TR');
}
