import part0 from './part0.json';
import part1 from './part1.json';
import part2 from './part2.json';
import part3 from './part3.json';
import part4 from './part4.json';
import part5 from './part5.json';

/**
 * English → Turkish dictionary for interface text that is written directly in
 * the components (instead of through `ui(en, tr)`). Used by
 * `components/i18n/AutoTranslate.tsx` when the site language is Turkish.
 *
 * part0 is generated from the existing `ui()` / `t()` pairs so wording stays
 * consistent; parts 1–4 cover the remaining text, plus category names that
 * come from the database. part5 holds API error and pop-up messages. Add new
 * phrases to any part.
 */
/** Curly and straight apostrophes are the same phrase. */
const key = (text: string) => text.replace(/[’‘]/g, "'");

const DICTIONARY = new Map<string, string>(
  Object.entries({ ...part0, ...part1, ...part2, ...part3, ...part4, ...part5 } as Record<string, string>).map(
    ([en, tr]) => [key(en), tr],
  ),
);

/** Sentences with a number or name in them; `{0}`, `{1}` are kept as-is. */
const PATTERNS: Array<[string, string]> = [
  ['Welcome back{0}', 'Tekrar hoş geldiniz{0}'],
  ['“{0}” was just sold.', '“{0}” az önce satıldı.'],
  ['“{0}” no longer has enough stock.', '“{0}” için yeterli stok kalmadı.'],
  ['“{0}” is not open to exchange.', '“{0}” takasa açık değil.'],
  ['“{0}” was removed.', '“{0}” kaldırıldı.'],
  ['Hand delivery isn’t available for “{0}”.', '“{0}” için elden teslim yok.'],
  ['Only {0} of “{1}” in stock.', '“{1}” ürününden stokta yalnızca {0} adet var.'],
  ['{0}: the minimum order is {1} pieces (you have {2}).', '{0}: minimum sipariş {1} adet (sizde {2}).'],
  ['Payment could not be started: {0}', 'Ödeme başlatılamadı: {0}'],
  ['Delete {0}', 'Sil: {0}'],
  ['Add {0} to bag', 'Sepete ekle: {0}'],
  ['Favourite {0}', 'Favorilere ekle: {0}'],
  ['Status for order {0}', 'Sipariş durumu: {0}'],
  ['{0} products from {1}', '{1} markasından {0} ürün'],
  ['Commission earned {0}', 'Kazanılan komisyon {0}'],
  ['Order #{0}', 'Sipariş #{0}'],
  ['Placed {0} · {1}', 'Sipariş tarihi {0} · {1}'],
  ['Search in {0}…', '{0} içinde ara…'],
  ['Search products from {0}...', '{0} ürünlerinde ara...'],
  ['Search {0}...', '{0} ara...'],
  ['Approve {0}?', '{0} onaylansın mı?'],
  ['Reject “{0}”', '“{0}” reddet'],
  ['Block “{0}”', '“{0}” engelle'],
  [
    'Paid {0} ad orders. Approve & set homepage column + search rank so Featured products appear on the storefront.',
    'Ücretli {0} reklam siparişleri. Öne çıkan ürünlerin mağazada görünmesi için onaylayıp ana sayfa sütununu ve arama sırasını belirleyin.',
  ],
  [
    'Open a {0} store to list products and receive orders. Approval usually takes a business day.',
    'Ürün listelemek ve sipariş almak için {0} mağaza açın. Onay genellikle bir iş günü sürer.',
  ],
];

/** Words that appear inside pattern placeholders (e.g. "Open a retail store…"). */
const PLACEHOLDER_WORDS = new Map([
  ['retail', 'bir perakende'],
  ['wholesale', 'bir toptan'],
  ['Retail', 'Perakende'],
  ['Wholesale', 'Toptan'],
]);

/** Like PATTERNS, but the placeholders match numbers only, so names are never rewritten. */
const NUMBER_PATTERNS: Array<[string, string]> = [
  ['{0} products', '{0} ürün'],
  ['{0} orders', '{0} sipariş'],
  ['{0} colours', '{0} renk'],
  ['{0} out of 5', '5 üzerinden {0}'],
  ['{0} under review', '{0} incelemede'],
  ['{0} in total', 'toplam {0}'],
  ['{0} new order waiting for you to accept.', 'Onayınızı bekleyen {0} yeni sipariş var.'],
  ['{0} new orders waiting for you to accept.', 'Onayınızı bekleyen {0} yeni sipariş var.'],
  ['My Cart ({0})', 'Sepetim ({0})'],
  ['Search all {0} items', '{0} ürünün tümünde ara'],
  ['Product image {0}', 'Ürün görseli {0}'],
  ['Product photo {0}', 'Ürün fotoğrafı {0}'],
  ['All ({0})', 'Tümü ({0})'],
  ['Pending ({0})', 'Bekleyen ({0})'],
  ['Approved ({0})', 'Onaylı ({0})'],
  ['Blocked ({0})', 'Engellenen ({0})'],
  ['Rejected ({0})', 'Reddedilen ({0})'],
  ['Active ({0})', 'Aktif ({0})'],
  ['Inactive ({0})', 'Pasif ({0})'],
  ['{0} categories', '{0} kategori'],
  ['{0} listings', '{0} ilan'],
  ['{0} pending approval', '{0} onay bekliyor'],
  ['{0} brands pending', '{0} marka bekliyor'],
  ['{0} listings · {1} sellers · {2} live posts', '{0} ilan · {1} satıcı · {2} yayındaki gönderi'],
  ['{0} wholesale · {1} retail', '{0} toptan · {1} perakende'],
  ['{0} social sellers · {1} posts', '{0} sosyal satıcı · {1} gönderi'],
  ['{0} orders · WS + retail', '{0} sipariş · toptan + perakende'],
  ['{0} orders found', '{0} sipariş bulundu'],
  ['{0} live · {1} draft', '{0} yayında · {1} taslak'],
  ['· {0} total', '· toplam {0}'],
  ['{0} payout waiting for the return window', 'İade süresini bekleyen {0} hakediş'],
  ['{0} payouts waiting for the return window', 'İade süresini bekleyen {0} hakediş'],
  ['{0} payout eligible now', 'Şimdi ödenebilir {0} hakediş'],
  ['{0} payouts eligible now', 'Şimdi ödenebilir {0} hakediş'],
  ['{0} days ago', '{0} gün önce'],
  ['{0} hours ago', '{0} saat önce'],
  ['{0} minutes ago', '{0} dakika önce'],
  ['Only {0} left', 'Son {0} ürün'],
  ['{0}% OFF', '%{0} İNDİRİM'],
  ['Show image {0}', '{0}. görseli göster'],
  ['MOQ {0}', 'Min. sipariş {0}'],
  ['Refund must be between 0 and {0} TRY.', 'İade 0 ile {0} TRY arasında olmalıdır.'],
  ['Amount must be between 0 and {0}.', 'Tutar 0 ile {0} arasında olmalıdır.'],
  ['Pick at least ₺{0} worth of products.', 'En az ₺{0} değerinde ürün seçin.'],
  ['₺{0} revenue', '₺{0} gelir'],
  ['₺{0}/piece', '₺{0}/adet'],
  ['Commission ₺{0} · Card fee ₺{1}', 'Komisyon ₺{0} · Kart kesintisi ₺{1}'],
];

const COMPILED = [
  ...PATTERNS.map(([en, tr]) => [en, tr, '(.+?)']),
  ...NUMBER_PATTERNS.map(([en, tr]) => [en, tr, '([\\d.,]+)']),
].map(([en, tr, slot]) => {
  const source = en
    .split(/(\{\d\})/)
    .map((part) => (/^\{\d\}$/.test(part) ? slot : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    .join('');
  return { re: new RegExp(`^${source}$`), tr };
});

const MONTHS: Record<string, string> = {
  Jan: 'Oca', Feb: 'Şub', Mar: 'Mar', Apr: 'Nis', May: 'May', Jun: 'Haz',
  Jul: 'Tem', Aug: 'Ağu', Sept: 'Eyl', Sep: 'Eyl', Oct: 'Eki', Nov: 'Kas', Dec: 'Ara',
};
const MONTHS_FULL: Record<string, string> = {
  January: 'Ocak', February: 'Şubat', March: 'Mart', April: 'Nisan', May: 'Mayıs', June: 'Haziran',
  July: 'Temmuz', August: 'Ağustos', September: 'Eylül', October: 'Ekim', November: 'Kasım', December: 'Aralık',
};
const MONTH_NAMES = [...Object.keys(MONTHS_FULL), ...Object.keys(MONTHS)].join('|');
// "28 Oct 2026", "Oct 28, 2026", "October 28, 2026, 4:08 PM" (dates formatted with an English locale).
const DATE_DMY = new RegExp(`^(\\d{1,2}) (${MONTH_NAMES})\\.? (\\d{4})(.*)$`);
const DATE_MDY = new RegExp(`^(${MONTH_NAMES})\\.? (\\d{1,2}), (\\d{4})(.*)$`);

function translateDate(text: string): string | null {
  const month = (m: string) => MONTHS_FULL[m] ?? MONTHS[m] ?? m;
  const rest = (r: string) => r.replace(/\bAM\b/, 'ÖÖ').replace(/\bPM\b/, 'ÖS');
  let m = text.match(DATE_DMY);
  if (m) return `${m[1]} ${month(m[2])} ${m[3]}${rest(m[4])}`;
  m = text.match(DATE_MDY);
  if (m) return `${m[2]} ${month(m[1])} ${m[3]}${rest(m[4])}`;
  m = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:, (\d{1,2})(:\d{2}(?::\d{2})?) (AM|PM))?$/);
  if (m && Number(m[1]) <= 12) {
    const day = `${m[2].padStart(2, '0')}.${m[1].padStart(2, '0')}.${m[3]}`;
    if (!m[4]) return day;
    const hour = (Number(m[4]) % 12) + (m[6] === 'PM' ? 12 : 0);
    return `${day} ${String(hour).padStart(2, '0')}${m[5]}`;
  }
  return null;
}

function lookupCore(text: string): string | null {
  const exact = DICTIONARY.get(key(text));
  if (exact) return exact;
  if (/\d/.test(text)) {
    const date = translateDate(text);
    if (date) return date;
  }
  for (const { re, tr } of COMPILED) {
    const m = text.match(re);
    if (m) {
      return tr.replace(/\{(\d)\}/g, (_, i: string) => {
        const value = m[Number(i) + 1] ?? '';
        return PLACEHOLDER_WORDS.get(value.trim()) ?? DICTIONARY.get(value.trim()) ?? value;
      });
    }
  }
  return null;
}

/**
 * Turkish for an English UI string, or null when it isn't known. Keeps the
 * surrounding whitespace and a trailing ":" / " *" so labels like "Notes:" or
 * "City *" match their base phrase.
 */
export function translateToTurkish(text: string): string | null {
  const m = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m) return null;
  const [, lead, rawCore, trail] = m;
  const core = rawCore.replace(/\s+/g, ' ');
  if (!core || !/[A-Za-z]/.test(core)) return null;

  let tr = lookupCore(core);
  if (!tr) {
    const suffix = core.match(/(\s*[:*]+)$/);
    if (suffix) {
      const base = lookupCore(core.slice(0, -suffix[1].length));
      if (base) tr = base + suffix[1];
    }
  }
  // Joined labels such as "Fashion · Turkey": translate the parts we know.
  if (!tr && core.includes(' · ')) {
    const parts = core.split(' · ');
    const translated = parts.map((part) => lookupCore(part) ?? part);
    if (translated.some((part, i) => part !== parts[i])) tr = translated.join(' · ');
  }
  return tr ? lead + tr + trail : null;
}
