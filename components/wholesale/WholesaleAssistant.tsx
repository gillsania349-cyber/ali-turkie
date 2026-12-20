'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useUi } from '@/components/i18n/UiText';

type Answer = {
  en: string;
  tr: string;
  href?: string;
  linkEn?: string;
  linkTr?: string;
  keys: string[];
  /** Prefer this entry when several keys match (higher wins). */
  weight?: number;
};

type ChatMessage = {
  role: 'bot' | 'user';
  text: string;
  href?: string;
  link?: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const ANSWERS: Answer[] = [
  {
    keys: ['minimum', 'moq', 'min order', 'minimum order', 'minimum siparis', 'en az siparis', 'min qty'],
    en: 'Each product shows its own MOQ under the price. Flexible products are ordered by the piece. Fixed packs are sold as a full carton.',
    tr: 'Her ürünün kendi minimum siparişi fiyatın altında yazar. Esnek ürünler adetle, sabit koliler tam koli olarak alınır.',
    href: '/wholesale/products',
    linkEn: 'Browse products',
    linkTr: 'Ürünlere git',
  },
  {
    keys: ['flexible', 'fixed pack', 'esnek', 'sabit koli', 'carton', 'buying mode', 'alim sekli', 'pack mode'],
    en: 'Flexible means you choose a quantity at or above the MOQ. A fixed pack is one sealed carton with a set quantity and a pack price. The green or red label on the card shows which one it is.',
    tr: 'Esnek seçenekte minimum adedin üzerinde miktar seçersiniz. Sabit koli, belirli adedi ve koli fiyatı olan kapalı bir kolidir. Karttaki yeşil veya kırmızı etiket hangisi olduğunu gösterir.',
  },
  {
    keys: ['price', 'pricing', 'wholesale price', 'fiyat', 'ne kadar', 'unit price', 'birim fiyat'],
    en: 'Wholesale prices are shown on each product card and product page. Some items also show a sale percentage. You must meet the MOQ to order.',
    tr: 'Toptan fiyatlar ürün kartında ve ürün sayfasında yazar. Bazı ürünlerde indirim oranı da görünür. Sipariş için minimum adedi tamamlamanız gerekir.',
    href: '/wholesale/products',
    linkEn: 'See prices',
    linkTr: 'Fiyatlara bak',
  },
  {
    keys: ['cart', 'sepet', 'add to cart', 'sepete', 'checkout'],
    en: 'Add to cart on a product opens the cart on the left. From there, open View cart to review quantities and continue to checkout.',
    tr: 'Üründeki Sepete ekle, sepeti solda açar. Sepete git ile adetleri kontrol edip ödemeye geçebilirsiniz.',
    href: '/wholesale/cart',
    linkEn: 'Open cart',
    linkTr: 'Sepeti aç',
  },
  {
    keys: ['wishlist', 'favorite', 'favourite', 'favori', 'heart', 'kalp'],
    en: 'The heart on the top-right of a product adds it to My Favorites. You need to be logged in. Open My Favorites from the header to see the list.',
    tr: 'Ürünün sağ üstündeki kalp, onu Favorilerime ekler. Bunun için giriş yapmış olmanız gerekir. Listeyi üst menüdeki Favorilerimden açabilirsiniz.',
    href: '/wholesale/favorites',
    linkEn: 'My Favorites',
    linkTr: 'Favorilerim',
  },
  {
    keys: ['rfq', 'quote', 'quotation', 'teklif', 'bulk quote', 'special quantity'],
    en: 'RFQ is in the header. Describe the product and quantity and the supplier replies with a wholesale offer.',
    tr: 'RFQ üst menüdedir. Ürünü ve adedi yazın, tedarikçi toptan teklif ile döner.',
    href: '/wholesale/rfq',
    linkEn: 'Open RFQ',
    linkTr: 'RFQ aç',
  },
  {
    keys: ['deliver', 'delivery', 'shipping', 'kargo', 'teslimat', 'ship', 'cargo'],
    en: 'The supplier prepares the order and ships it to your warehouse or store. Full terms are on the Delivery page.',
    tr: 'Siparişi tedarikçi hazırlar ve deponuza veya mağazanıza gönderir. Koşullar Teslimat sayfasındadır.',
    href: '/legal/delivery',
    linkEn: 'Delivery terms',
    linkTr: 'Teslimat koşulları',
  },
  {
    keys: ['return', 'refund', 'cancel', 'iptal', 'iade', 'damaged', 'hasar', 'cayma'],
    en: 'For a damaged delivery or a cancellation, send the order number from Contact us on the homepage, or read Cancellation & Refund.',
    tr: 'Hasarlı teslimat veya iptal için ana sayfadaki Bize ulaşın formuna sipariş numarasını yazın ya da İptal ve İade sayfasındadır.',
    href: '/legal/cancellation-and-refund',
    linkEn: 'Cancellation & Refund',
    linkTr: 'İptal ve İade',
  },
  {
    keys: ['contact', 'phone', 'email', 'telefon', 'iletisim', 'support', 'help', 'yardim', 'address', 'adres'],
    en: 'Call 0212 458 97 75 or email info@ersinshoes.com. You can also use Contact us on the homepage and choose Issue or Guidance. The office is Emin Sinan Mah. Emin Sinan Hamamı Sk. No:15C, Fatih / İstanbul.',
    tr: '0212 458 97 75’i arayın veya info@ersinshoes.com adresine yazın. Ana sayfadaki Bize ulaşın formunda Sorun veya Yönlendirme de seçebilirsiniz. Adres: Emin Sinan Mah. Emin Sinan Hamamı Sk. No:15C, Fatih / İstanbul.',
    href: '/wholesale#ws-help',
    linkEn: 'Contact us',
    linkTr: 'Bize ulaşın',
  },
  {
    weight: 12,
    keys: [
      'become a seller',
      'apply as supplier',
      'apply as a supplier',
      'want to sell',
      'sell on',
      'how to sell',
      'register brand',
      'satici ol',
      'satici basvuru',
      'tedarikci basvuru',
      'basvuru yap',
    ],
    en: 'To sell, open Sell on Gedikpaşa and apply as a supplier. You must provide company/tax details, contact info and IBAN. After approval you manage products from the wholesale panel.',
    tr: 'Satmak için Gedikpaşa’da sat bağlantısını açıp tedarikçi başvurusu yapın. Şirket/vergi, iletişim ve IBAN bilgileri gerekir. Onaydan sonra ürünleri toptan panelden yönetirsiniz.',
    href: '/wholesale/brands/register',
    linkEn: 'Apply as a supplier',
    linkTr: 'Tedarikçi başvurusu',
  },
  {
    weight: 14,
    keys: [
      'seller criteria',
      'seller requirements',
      'supplier criteria',
      'supplier requirements',
      'satici sart',
      'satici kosul',
      'tedarikci sart',
      'who can sell',
      'kim satabilir',
      'seller agreement',
      'satici sozlesme',
    ],
    en: 'Seller criteria: apply with correct identity/company, tax, contact and bank (IBAN) details. Every seller is reviewed before going live. You must list real products only — no counterfeit, stolen or illegal goods. Full rules are in the Seller Membership Agreement.',
    tr: 'Satıcı kriterleri: kimlik/şirket, vergi, iletişim ve banka (IBAN) bilgilerini doğru vererek başvurun. Her satıcı yayına girmeden önce incelenir. Yalnızca gerçek ürünler listelenir — sahte, çalıntı veya yasal olmayan ürün yok. Ayrıntılar Satıcı Üyelik Sözleşmesindedir.',
    href: '/legal/seller-agreement',
    linkEn: 'Seller agreement',
    linkTr: 'Satıcı sözleşmesi',
  },
  {
    weight: 14,
    keys: [
      'membership',
      'uyelik sart',
      'uyelik kosul',
      'member criteria',
      'account rules',
      'terms of use',
      'kullanim kosul',
      'uyelik sozlesme',
    ],
    en: 'Membership criteria: give correct and up-to-date details, keep your account private, and follow the law. Misleading info is your responsibility. Full rules are in Terms of Use & Membership.',
    tr: 'Üyelik şartları: doğru ve güncel bilgi verin, hesabınızı paylaşmayın, mevzuata uyun. Yanlış bilgiden kullanıcı sorumludur. Ayrıntılar Kullanım Koşulları ve Üyelik Sözleşmesindedir.',
    href: '/legal/terms',
    linkEn: 'Terms of use',
    linkTr: 'Kullanım koşulları',
  },
  {
    weight: 13,
    keys: [
      'condition',
      'conditions',
      'criteria',
      'policy',
      'policies',
      'rules',
      'kosul',
      'kosullar',
      'kriter',
      'sart',
      'politik',
      'yasal',
      'legal',
    ],
    en: 'Site conditions and criteria are in Legal: Terms of Use, Seller Agreement, Delivery, Cancellation & Refund, Privacy, KVKK, Distance Sales, and Commission & Payment. Open Legal for the full list.',
    tr: 'Site koşulları ve kriterler Yasal bölümündedir: Kullanım Koşulları, Satıcı Sözleşmesi, Teslimat, İptal ve İade, Gizlilik, KVKK, Mesafeli Satış, Komisyon ve Ödeme. Tam liste için Yasal’ı açın.',
    href: '/legal',
    linkEn: 'Legal documents',
    linkTr: 'Yasal belgeler',
  },
  {
    keys: ['privacy', 'gizlilik', 'kvkk'],
    en: 'Privacy Policy and KVKK explain how account, order and contact data are used and your rights.',
    tr: 'Gizlilik Politikası ve KVKK; hesap, sipariş ve iletişim verilerinin nasıl işlendiğini ve haklarınızı anlatır.',
    href: '/legal/privacy',
    linkEn: 'Privacy policy',
    linkTr: 'Gizlilik politikası',
  },
  {
    keys: ['commission', 'komisyon', 'payout', 'hakedis', 'seller payment'],
    en: 'Seller payouts and commission rules are in the Commission & Payment policy.',
    tr: 'Satıcı ödemeleri ve komisyon kuralları Komisyon ve Ödeme politikasındadır.',
    href: '/legal/commission-and-payment',
    linkEn: 'Commission & payment',
    linkTr: 'Komisyon ve ödeme',
  },
  {
    keys: ['distance sales', 'mesafeli', 'sales contract', 'satis sozlesme', 'sales policy'],
    en: 'B2B / B2C sales rules are in the Distance Sales Contract and sales policies.',
    tr: 'B2B / B2C satış kuralları Mesafeli Satış Sözleşmesi ve satış politikalarındadır.',
    href: '/legal/distance-sales-contract',
    linkEn: 'Distance sales contract',
    linkTr: 'Mesafeli satış',
  },
  {
    keys: ['verified', 'dogrulan', 'tax checked', 'id check'],
    en: 'Verified suppliers pass review of tax certificate, trade registry and contact details before they go live on the marketplace.',
    tr: 'Doğrulanmış tedarikçiler yayına girmeden önce vergi levhası, ticaret sicili ve iletişim bilgileriyle incelenir.',
    href: '/wholesale/about',
    linkEn: 'About Gedikpaşa',
    linkTr: 'Hakkımızda',
  },
  {
    keys: ['coupon', 'kupon', 'discount', 'indirim', 'promo code'],
    en: 'Discount coupons are on My Discount Coupons. You can save a coupon there. For a discount on a live order, write to support with the order details.',
    tr: 'İndirim kuponları İndirim kuponlarım sayfasındadır. Kuponu orada saklayabilirsiniz. Açık bir siparişe indirim için sipariş bilgisiyle desteğe yazın.',
    href: '/wholesale/coupons',
    linkEn: 'Discount coupons',
    linkTr: 'İndirim kuponları',
  },
  {
    keys: ['search', 'find product', 'ara', 'urun bul', 'how to search'],
    en: 'Use the search bar at the top. It suggests products, categories, brands, and pages. Choose one to open it.',
    tr: 'Üstteki arama çubuğunu kullanın. Ürün, kategori, marka ve sayfa önerir. Birini seçince o sayfa açılır.',
  },
  {
    keys: ['login', 'log in', 'sign up', 'signup', 'account', 'hesap', 'giris', 'kayit', 'password', 'sifre', 'register'],
    en: 'Log in or create an account from the header. Favorites and order history need an account. Password help is on the login page.',
    tr: 'Üst menüden giriş yapın veya hesap açın. Favoriler ve sipariş geçmişi hesap ister. Şifre yardımı giriş sayfasındadır.',
    href: '/auth/login',
    linkEn: 'Log in',
    linkTr: 'Giriş yap',
  },
  {
    keys: ['order', 'orders', 'siparis', 'track order', 'siparis takip', 'my orders'],
    en: 'Your wholesale orders are under My Orders after you log in. Open an order to see its status.',
    tr: 'Toptan siparişleriniz girişten sonra Siparişlerimdedir. Durumu görmek için siparişi açın.',
    href: '/wholesale/orders',
    linkEn: 'My Orders',
    linkTr: 'Siparişlerim',
  },
  {
    keys: ['brand', 'brands', 'marka', 'markalar', 'supplier', 'suppliers', 'wholesaler'],
    en: 'Brands lists approved wholesale suppliers. Open a brand to see its products.',
    tr: 'Markalar, onaylı toptan tedarikçileri listeler. Ürünlerini görmek için markayı açın.',
    href: '/wholesale/brands',
    linkEn: 'Brands',
    linkTr: 'Markalar',
  },
  {
    keys: ['categor', 'kategori', 'all categories'],
    en: 'All Categories is on the lavender bar. Hover a category to see its subcategories and open that catalog.',
    tr: 'Tüm kategoriler lila çubuktadır. Bir kategorinin üzerine gelince alt kategoriler açılır ve o kataloğa geçebilirsiniz.',
    href: '/wholesale/products',
    linkEn: 'All products',
    linkTr: 'Tüm ürünler',
  },
  {
    keys: ['language', 'english', 'turkish', 'dil', 'turkce', 'ingilizce'],
    en: 'Switch between EN and TR with the language control in the header.',
    tr: 'Üst menüdeki dil düğmesiyle EN ve TR arasında geçiş yapabilirsiniz.',
  },
  {
    keys: ['what is', 'about', 'gedikpasa', 'gedikpaşa', 'hakkinda', 'marketplace', 'who are', 'this site', 'this website'],
    en: 'Gedikpaşa is a marketplace for wholesale, retail and social trade. Store buyers order from verified suppliers; brands sell to shoppers; the community discovers products together.',
    tr: 'Gedikpaşa; toptan, perakende ve sosyal ticaret için bir pazaryeridir. Mağazalar doğrulanmış tedarikçilerden alır, markalar müşterilere satar, topluluk ürünleri birlikte keşfeder.',
    href: '/wholesale/about',
    linkEn: 'About us',
    linkTr: 'Hakkımızda',
  },
  {
    keys: ['advertise', 'advertis', 'campaign', 'reklam', 'tanitim', 'featured'],
    en: 'Advertise promotes a brand or product on the website Featured strip, or via Google, YouTube, Instagram and Facebook packages. Open Advertise to see packages and track campaigns in your dashboard.',
    tr: 'Tanıtım; marka veya ürünü sitede Öne çıkanlar şeridinde ya da Google, YouTube, Instagram ve Facebook paketleriyle tanıtır. Paketler için Tanıtım’ı açın; kampanyaları panelden takip edin.',
    href: '/wholesale/advertise',
    linkEn: 'Advertise packages',
    linkTr: 'Tanıtım paketleri',
  },
  {
    keys: ['detail', 'more details', 'product page', 'detay'],
    en: 'More details on a product card opens that product’s page, with the full description, pack options, and quantity.',
    tr: 'Ürün kartındaki Daha fazla detay, açıklama, koli seçenekleri ve adedin olduğu ürün sayfasını açar.',
  },
  {
    keys: ['payment', 'pay', 'odeme', 'invoice', 'fatura', '3d secure', 'credit card', 'kart'],
    en: 'Checkout starts from the cart with 3D Secure card payment. For payment terms or an invoice question, use Contact us and include the order number.',
    tr: 'Ödeme sepetten 3D Secure kart ile başlar. Ödeme koşulları veya fatura için Bize ulaşın formunu kullanın ve sipariş numarasını yazın.',
    href: '/wholesale#ws-help',
    linkEn: 'Ask about payment',
    linkTr: 'Ödeme için yazın',
  },
  {
    keys: ['swap', 'exchange', 'takas'],
    en: 'Member-to-member swap of unused items is on Retail Swap. Seller-to-seller stock exchange is under the retail seller dashboard Exchanges section.',
    tr: 'Kullanılmamış ürünlerin üye takası Perakende Swap sayfasındadır. Satıcılar arası stok değişimi perakende satıcı panelindeki Takas / Exchanges bölümündedir.',
    href: '/retail/swap',
    linkEn: 'Open Swap',
    linkTr: 'Swap’ı aç',
  },
  {
    keys: ['retail', 'perakende', 'shop as customer', 'b2c'],
    en: 'Retail is the shopper storefront. Wholesale on this site is for store buyers ordering from verified suppliers in bulk.',
    tr: 'Perakende, son müşteri vitrinidir. Bu sitedeki toptan ise doğrulanmış tedarikçilerden toplu alan mağazalar içindir.',
    href: '/retail',
    linkEn: 'Open retail',
    linkTr: 'Perakendeyi aç',
  },
  {
    keys: ['social', 'community', 'sosyal'],
    en: 'Social is the community side of Gedikpaşa for discovering and sharing products. Wholesale remains for bulk B2B ordering.',
    tr: 'Sosyal; ürün keşfi ve paylaşım için Gedikpaşa’nın topluluk tarafıdır. Toptan, B2B toplu sipariş içindir.',
    href: '/social',
    linkEn: 'Open social',
    linkTr: 'Sosyal’i aç',
  },
  {
    keys: ['stock', 'in stock', 'stok', 'availability', 'available'],
    en: 'Stock is shown on product cards and product pages. If stock is zero you cannot add that option to cart. Contact the supplier via RFQ for larger restocks.',
    tr: 'Stok ürün kartında ve ürün sayfasında görünür. Stok sıfırsa o seçeneği sepete ekleyemezsiniz. Daha büyük tedarik için RFQ ile yazın.',
    href: '/wholesale/products',
    linkEn: 'Browse products',
    linkTr: 'Ürünlere git',
  },
  {
    keys: ['how to buy', 'how do i order', 'nasil alirim', 'nasil siparis', 'buy wholesale'],
    en: 'Browse products, open one, choose flexible quantity or a fixed pack, add to cart, then checkout. Or send an RFQ for a custom quantity.',
    tr: 'Ürünlere göz atın, birini açın, esnek adet veya sabit koli seçin, sepete ekleyip ödeyin. Özel miktar için RFQ da gönderebilirsiniz.',
    href: '/wholesale/products',
    linkEn: 'Start shopping',
    linkTr: 'Alışverişe başla',
  },
  {
    keys: ['dashboard', 'seller panel', 'panel', 'manage products'],
    en: 'Approved suppliers manage products, orders and ads from the wholesale seller dashboard after login.',
    tr: 'Onaylı tedarikçiler girişten sonra toptan satıcı panelinden ürün, sipariş ve reklamları yönetir.',
    href: '/wholesale/dashboard',
    linkEn: 'Seller dashboard',
    linkTr: 'Satıcı paneli',
  },
];

const STOP_WORDS = new Set(
  foldList([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'to', 'of', 'in', 'on', 'for', 'and', 'or', 'what', 'where',
    'when', 'who', 'how', 'why', 'do', 'does', 'did', 'can', 'could', 'please', 'me', 'my', 'your', 'you', 'i',
    'this', 'that', 'with', 'from', 'about', 'any', 'some', 'there', 'here', 'tell', 'show', 'need', 'want',
    'nedir', 'nerede', 'nasil', 'nasıl', 'ne', 'bir', 'bu', 'su', 'şu', 'mi', 'mı', 'mu', 'mü', 'var', 'yok',
    'icin', 'için', 'ben', 'sen', 'bana', 'sana', 'ile', 'veya', 've', 'da', 'de', 'ki',
  ]),
);

function foldList(values: string[]) {
  return values.map((v) => fold(v));
}

function fold(value: string) {
  return value
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Match phrase keys as substrings; single-word keys as whole words (avoids "sell" in "wholesellers"). */
function includesKey(haystack: string, key: string) {
  const k = fold(key);
  if (!k) return false;
  if (k.includes(' ')) return haystack.includes(k);
  return new RegExp(`(?:^|\\s)${k}(?:s|es|er|ers|ing)?(?:\\s|$)`).test(haystack);
}

function tokens(text: string) {
  return fold(text)
    .split(' ')
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

function isSupplierCountQuestion(text: string) {
  const asksCount =
    includesKey(text, 'how many') ||
    includesKey(text, 'number of') ||
    includesKey(text, 'count') ||
    includesKey(text, 'kac') ||
    includesKey(text, 'kaç') ||
    text.includes('kac ') ||
    text.includes('how many');
  const aboutSuppliers =
    includesKey(text, 'wholesaler') ||
    includesKey(text, 'wholesellers') ||
    includesKey(text, 'supplier') ||
    includesKey(text, 'suppliers') ||
    includesKey(text, 'seller') ||
    includesKey(text, 'sellers') ||
    includesKey(text, 'brand') ||
    includesKey(text, 'brands') ||
    includesKey(text, 'tedarikci') ||
    includesKey(text, 'satici') ||
    includesKey(text, 'marka');
  return asksCount && aboutSuppliers;
}

function isProductHuntQuestion(text: string) {
  return (
    includesKey(text, 'have') ||
    includesKey(text, 'find') ||
    includesKey(text, 'looking for') ||
    includesKey(text, 'search for') ||
    includesKey(text, 'do you sell') ||
    includesKey(text, 'stock of') ||
    includesKey(text, 'var mi') ||
    includesKey(text, 'var mı') ||
    includesKey(text, 'ariyorum') ||
    includesKey(text, 'arıyorum') ||
    includesKey(text, 'bul') ||
    includesKey(text, 'urun')
  );
}

async function fetchApprovedSupplierCount(): Promise<number | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/wholesale-brands/approved?limit=100`);
    if (!res.ok) return null;
    const data = await res.json();
    if (typeof data?.pagination?.total === 'number') return data.pagination.total;
    if (Array.isArray(data?.brands)) return data.brands.length;
    return null;
  } catch {
    return null;
  }
}

async function searchLiveProducts(query: string): Promise<Array<{ name: string; slug: string }>> {
  const q = query.trim();
  if (q.length < 2) return [];
  try {
    const res = await fetch(
      `${API_BASE_URL}/wholesale-products?search=${encodeURIComponent(q)}&limit=5&page=1`,
    );
    if (!res.ok) return [];
    const data = await res.json();
    const products = Array.isArray(data?.products) ? data.products : [];
    return products
      .map((p: any) => ({ name: String(p.name || ''), slug: String(p.slug || '') }))
      .filter((p: { name: string; slug: string }) => p.name && p.slug);
  } catch {
    return [];
  }
}

function scoreAnswer(entry: Answer, text: string, words: string[]) {
  let keyScore = 0;
  for (const key of entry.keys) {
    if (includesKey(text, key)) keyScore += Math.max(3, fold(key).length);
  }
  if (keyScore <= 0) {
    // Soft token overlap against answer keys (helps freer wording)
    const keyWords = entry.keys.flatMap((k) => fold(k).split(' ')).filter(Boolean);
    const overlap = words.filter((w) => keyWords.some((k) => k === w || k.startsWith(w) || w.startsWith(k))).length;
    if (overlap === 0) return 0;
    keyScore = overlap * 2;
  }
  return keyScore + (entry.weight || 0);
}

async function answerQuestion(question: string, locale: 'en' | 'tr'): Promise<Omit<ChatMessage, 'role'>> {
  const text = fold(question);
  const words = tokens(question);

  if (isSupplierCountQuestion(text)) {
    const count = await fetchApprovedSupplierCount();
    if (count != null) {
      return locale === 'tr'
        ? {
            text: `Şu an sitede yaklaşık ${count} onaylı toptan tedarikçi / marka görünüyor. Tam liste Markalar sayfasındadır; sayı onaylı satıcılarla değişebilir.`,
            href: '/wholesale/brands',
            link: 'Markalar',
          }
        : {
            text: `There are about ${count} approved wholesale suppliers / brands on the site right now. See the full list on Brands — the number changes as sellers are approved.`,
            href: '/wholesale/brands',
            link: 'Brands',
          };
    }
    return locale === 'tr'
      ? {
          text: 'Canlı sayıyı şu an alamadım. Onaylı toptan tedarikçileri Markalar sayfasında görebilirsiniz.',
          href: '/wholesale/brands',
          link: 'Markalar',
        }
      : {
          text: 'I could not load the live count right now. You can see approved wholesale suppliers on the Brands page.',
          href: '/wholesale/brands',
          link: 'Brands',
        };
  }

  let best: Answer | null = null;
  let bestScore = 0;
  for (const entry of ANSWERS) {
    const score = scoreAnswer(entry, text, words);
    if (score > bestScore) {
      best = entry;
      bestScore = score;
    }
  }

  const searchQuery = words.slice(0, 6).join(' ');
  const shouldSearchProducts =
    (isProductHuntQuestion(text) || bestScore < 8) && searchQuery.length >= 2;

  if (shouldSearchProducts) {
    const found = await searchLiveProducts(searchQuery);
    if (found.length) {
      const names = found
        .slice(0, 3)
        .map((p) => p.name)
        .join(locale === 'tr' ? '; ' : '; ');
      return locale === 'tr'
        ? {
            text: `Kataloğumda buna yakın ürünler buldum: ${names}. Daha fazlası için ürün sayfalarına bakın veya aramayı kullanın.`,
            href: `/wholesale/products?search=${encodeURIComponent(searchQuery)}`,
            link: 'Ürünlerde ara',
          }
        : {
            text: `I found matching products in the catalog: ${names}. Open the product list for more, or use search at the top.`,
            href: `/wholesale/products?search=${encodeURIComponent(searchQuery)}`,
            link: 'Search products',
          };
    }
  }

  if (!best || bestScore < 3) {
    return locale === 'tr'
      ? {
          text: 'Bunu sitedeki bilgilerle net eşleştiremedim. Ürün, minimum sipariş, koli, sepet, teslimat, satıcı kriterleri, yasal koşullar, kupon veya hesap diye sorabilirsiniz. Özel konu için 0212 458 97 75 veya info@ersinshoes.com.',
          href: '/legal',
          link: 'Yasal belgeler',
        }
      : {
          text: 'I could not match that clearly to the site. Try asking about products, MOQ, packs, cart, delivery, seller criteria, legal conditions, coupons, or account. For a specific issue call 0212 458 97 75 or email info@ersinshoes.com.',
          href: '/legal',
          link: 'Legal documents',
        };
  }

  return {
    text: locale === 'tr' ? best.tr : best.en,
    href: best.href,
    link: locale === 'tr' ? best.linkTr : best.linkEn,
  };
}

export default function WholesaleAssistant() {
  const ui = useUi();
  const locale = ui('en', 'tr') === 'tr' ? 'tr' : 'en';
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'bot',
      text: ui(
        'Ask about Gedikpaşa — products, cart, delivery, account, site conditions, or seller criteria. I answer from this website’s pages and live catalog.',
        'Gedikpaşa hakkında sorun — ürün, sepet, teslimat, hesap, site koşulları veya satıcı kriterleri. Yanıtlar bu sitenin sayfaları ve canlı kataloguna göredir.',
      ),
    },
  ]);

  const suggestions = [
    ui('What is the minimum order?', 'Minimum sipariş nedir?'),
    ui('What are the seller criteria?', 'Satıcı kriterleri nelerdir?'),
    ui('Where are the site conditions?', 'Site koşulları nerede?'),
    ui('How many wholesalers are on this site?', 'Bu sitede kaç toptancı var?'),
    ui('Do you have sneakers?', 'Sneaker var mı?'),
    ui('How do I buy wholesale?', 'Toptan nasıl alırım?'),
  ];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy, open]);

  async function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setMessages((current) => [...current, { role: 'user', text: trimmed }]);
    setInput('');
    try {
      const reply = await answerQuestion(trimmed, locale);
      setMessages((current) => [
        ...current,
        { role: 'bot', text: reply.text, href: reply.href, link: reply.link },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-[75] flex flex-col items-end">
      {open ? (
        <div className="mb-3 flex h-[min(520px,70vh)] w-[min(100vw-2.5rem,360px)] flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-[#111114] px-4 py-3 text-white">
            <div>
              <p className="text-sm font-extrabold">{ui('Gedikpaşa assistant', 'Gedikpaşa asistanı')}</p>
              <p className="text-[11px] text-white/70">{ui('Answers about this website', 'Bu site hakkında yanıtlar')}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="text-sm font-semibold text-white/80" aria-label={ui('Close', 'Kapat')}>
              {ui('Close', 'Kapat')}
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={
                  message.role === 'user'
                    ? 'ml-8 rounded-2xl bg-[#F3F3F3] px-3 py-2 text-sm text-[#1F2937]'
                    : 'mr-6 text-sm leading-relaxed text-[#1F2937]'
                }
              >
                <p>{message.text}</p>
                {message.href && message.link ? (
                  <Link
                    href={message.href}
                    className="mt-1 inline-block text-xs font-bold text-[#1A1A1F] underline-offset-2 hover:underline"
                    onClick={() => setOpen(false)}
                  >
                    {message.link}
                  </Link>
                ) : null}
              </div>
            ))}
            {busy ? (
              <p className="mr-6 text-xs font-medium text-[#94A3B8]">{ui('Looking that up…', 'Bakıyorum…')}</p>
            ) : null}
            {messages.length < 3 ? (
              <div className="flex flex-col gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => ask(suggestion)}
                    className="rounded-full border border-[#E2E8F0] px-3 py-1.5 text-left text-xs font-semibold text-[#1A1A1F] hover:bg-[#F8FAFC]"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
            <div ref={endRef} />
          </div>
          <form
            className="flex gap-2 border-t border-[#E2E8F0] p-3"
            onSubmit={(event) => {
              event.preventDefault();
              ask(input);
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={ui('Ask about the site', 'Site hakkında sorun')}
              className="min-w-0 flex-1 rounded-full border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-[#CBD5E1]"
              disabled={busy}
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="rounded-full bg-[#1A1A1F] px-3 text-sm font-bold text-white disabled:opacity-60"
            >
              {busy ? ui('…', '…') : ui('Send', 'Gönder')}
            </button>
          </form>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1A1A1F] text-white shadow-lg"
        aria-label={ui('Ask the assistant', 'Asistana sorun')}
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 8.5h10M7 12h6" />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 20l-4.2-3.2H7a4 4 0 01-4-4V7.5a4 4 0 014-4h10a4 4 0 014 4V12.8a4 4 0 01-4 4h-.2L12 20z"
          />
        </svg>
      </button>
    </div>
  );
}
