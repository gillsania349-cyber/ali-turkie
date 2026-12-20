'use client';

import Link from 'next/link';
import { categoryIcon } from '@/components/wholesale/category-icon';
import WsIcon from '@/components/wholesale/WsIcon';

type Subcategory = {
  id: string;
  name: string;
  slug: string;
};

type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  subcategories?: Subcategory[];
};

type Promo = { eyebrow: string; title: string; text: string };

const PROMOS: Array<{ match: string; en: Promo; tr: Promo }> = [
  {
    match: 'fashion',
    en: {
      eyebrow: 'Fashion collection',
      title: 'Style for Every You',
      text: 'Discover the latest trends in fashion, from casual to elegant.',
    },
    tr: {
      eyebrow: 'Moda koleksiyonu',
      title: 'Her tarza uygun',
      text: 'Gündelikten şıklığa, güncel moda trendlerini keşfedin.',
    },
  },
  {
    match: 'electron',
    en: {
      eyebrow: 'Electronics collection',
      title: 'Gear That Keeps Up',
      text: 'Phones, computers, and accessories from verified suppliers.',
    },
    tr: {
      eyebrow: 'Elektronik koleksiyonu',
      title: 'İşe yarayan teknoloji',
      text: 'Doğrulanmış tedarikçilerden telefon, bilgisayar ve aksesuar.',
    },
  },
  {
    match: 'home',
    en: {
      eyebrow: 'Home collection',
      title: 'Rooms, Ready to Stock',
      text: 'Furniture and decor for the rooms your customers live in.',
    },
    tr: {
      eyebrow: 'Ev koleksiyonu',
      title: 'Stoklamaya hazır odalar',
      text: 'Müşterilerinizin yaşadığı odalar için mobilya ve dekor.',
    },
  },
  {
    match: 'beauty',
    en: {
      eyebrow: 'Beauty collection',
      title: 'Care, Made to Sell',
      text: 'Skincare, makeup, and fragrance in wholesale quantities.',
    },
    tr: {
      eyebrow: 'Güzellik koleksiyonu',
      title: 'Satışa hazır bakım',
      text: 'Toptan cilt bakımı, makyaj ve parfüm.',
    },
  },
  {
    match: 'sport',
    en: {
      eyebrow: 'Sports collection',
      title: 'Move More, Stock More',
      text: 'Apparel, equipment, and outdoor gear for active buyers.',
    },
    tr: {
      eyebrow: 'Spor koleksiyonu',
      title: 'Hareket için stok',
      text: 'Aktif alıcılar için giyim, ekipman ve outdoor ürünleri.',
    },
  },
  {
    match: 'food',
    en: {
      eyebrow: 'Food collection',
      title: 'Pantry, Packed to Order',
      text: 'Staples, snacks, and drinks ready for wholesale shelves.',
    },
    tr: {
      eyebrow: 'Gıda koleksiyonu',
      title: 'Siparişe hazır kiler',
      text: 'Toptan raflar için temel gıda, atıştırmalık ve içecek.',
    },
  },
  {
    match: 'book',
    en: {
      eyebrow: 'Books & media',
      title: 'Stories on the Shelf',
      text: 'Books, stationery, and media for shops and schools.',
    },
    tr: {
      eyebrow: 'Kitap ve medya',
      title: 'Raftaki hikayeler',
      text: 'Mağazalar ve okullar için kitap, kırtasiye ve medya.',
    },
  },
  {
    match: 'foot',
    en: {
      eyebrow: 'Footwear collection',
      title: 'A Pair for Every Step',
      text: 'Sneakers, boots, and sandals in the sizes buyers ask for.',
    },
    tr: {
      eyebrow: 'Ayakkabı koleksiyonu',
      title: 'Her adım için bir çift',
      text: 'Alıcıların istediği bedenlerde spor, bot ve sandalet.',
    },
  },
  {
    match: 'baby',
    en: {
      eyebrow: 'Baby & toy collection',
      title: 'Little Things, Big Orders',
      text: 'Clothing, care, and toys for the youngest customers.',
    },
    tr: {
      eyebrow: 'Bebek ve oyuncak',
      title: 'Küçük ürünler, büyük sipariş',
      text: 'En küçük müşteriler için giyim, bakım ve oyuncak.',
    },
  },
  {
    match: 'auto',
    en: {
      eyebrow: 'Auto & hardware',
      title: 'Tools for the Job',
      text: 'Parts, hardware, and garden supplies from one list.',
    },
    tr: {
      eyebrow: 'Oto ve hırdavat',
      title: 'İşe uygun araçlar',
      text: 'Yedek parça, hırdavat ve bahçe ürünleri tek listede.',
    },
  },
  {
    match: 'pet',
    en: {
      eyebrow: 'Pet shop',
      title: 'For Every Companion',
      text: 'Food and accessories for cats, dogs, and the rest of the shop.',
    },
    tr: {
      eyebrow: 'Pet shop',
      title: 'Her dost için',
      text: 'Kedi, köpek ve diğerleri için mama ve aksesuar.',
    },
  },
  {
    match: 'office',
    en: {
      eyebrow: 'Office collection',
      title: 'Desks, Fully Supplied',
      text: 'Furniture, printers, and stationery for working rooms.',
    },
    tr: {
      eyebrow: 'Ofis koleksiyonu',
      title: 'Eksiksiz masalar',
      text: 'Çalışma alanları için mobilya, yazıcı ve kırtasiye.',
    },
  },
];

function promoFor(category: Category, locale: 'en' | 'tr'): Promo {
  const value = category.name.toLowerCase();
  const found = PROMOS.find((item) => value.includes(item.match));
  if (found) return locale === 'tr' ? found.tr : found.en;
  return locale === 'tr'
    ? {
        eyebrow: category.name,
        title: category.name,
        text: category.description || 'Bu kategorideki toptan ürünlere göz atın.',
      }
    : {
        eyebrow: `${category.name} collection`,
        title: category.name,
        text: category.description || 'Browse the wholesale products in this category.',
      };
}

export default function WholesaleCategoryMenu({
  categories,
  hoveredCategoryId,
  onHover,
  locale,
  shopLabel,
}: {
  categories: Category[];
  hoveredCategoryId: string | null;
  onHover: (id: string) => void;
  locale: 'en' | 'tr';
  shopLabel: string;
}) {
  const active = categories.find((category) => category.id === hoveredCategoryId) || categories[0];
  if (!active) return null;
  const promo = promoFor(active, locale);
  const subs = active.subcategories || [];

  return (
    <div className="flex max-h-[min(78vh,760px)] overflow-hidden rounded-2xl border border-[#ece4ea] bg-white shadow-[0_24px_60px_-12px_rgba(17,17,20,0.18),0_4px_14px_rgba(17,17,20,0.05)]">
      <div className="w-[292px] shrink-0 overflow-y-auto border-r border-[var(--gp-acc-soft,#efe6ec)] bg-gradient-to-b from-[#FBF7F9] to-[#F6F0F3] px-2.5 py-3">
        {categories.map((category) => {
          const selected = category.id === active.id;
          return (
            <Link
              key={category.id}
              href={`/wholesale/products?category=${category.slug}`}
              onMouseEnter={() => onHover(category.id)}
              className={`group relative mb-0.5 flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-all duration-200 ease-out ${
                selected
                  ? 'bg-white text-[var(--gp-acc,#7A2E4A)] shadow-[0_2px_10px_rgba(122,46,74,0.10)] ring-1 ring-[var(--gp-acc,#7A2E4A)]/10'
                  : 'text-[#1F2937] hover:bg-white/70 hover:text-[var(--gp-acc,#7A2E4A)]'
              }`}
            >
              <span
                aria-hidden
                className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[var(--gp-acc,#7A2E4A)] transition-opacity duration-200 ${selected ? 'opacity-100' : 'opacity-0'}`}
              />
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 ${
                  selected ? 'bg-[var(--gp-acc,#7A2E4A)] text-white' : 'bg-white text-[#475569] ring-1 ring-[#ece4ea] group-hover:text-[var(--gp-acc,#7A2E4A)]'
                }`}
              >
                <WsIcon name={categoryIcon(category.name)} className="h-[17px] w-[17px]" />
              </span>
              <span className="min-w-0 flex-1 truncate">{category.name}</span>
              <WsIcon
                name="chevron"
                className={`h-4 w-4 shrink-0 transition-all duration-200 ${
                  selected ? 'translate-x-0.5 text-[var(--gp-acc,#7A2E4A)]' : 'text-[#CBB3BF] group-hover:translate-x-0.5 group-hover:text-[var(--gp-acc,#7A2E4A)]'
                }`}
              />
            </Link>
          );
        })}
      </div>

      <div className="min-w-0 flex-1 overflow-y-auto bg-white px-8 py-6">
        <h3 className="relative inline-block text-[1.35rem] font-extrabold tracking-tight text-[#1F2937]">
          {active.name}
          <span className="absolute -bottom-1.5 left-0 h-[3px] w-8 rounded-full bg-[var(--gp-acc,#7A2E4A)]" />
        </h3>

        {subs.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-0.5">
            {subs.map((sub) => (
              <Link
                key={sub.id}
                href={`/wholesale/products?category=${active.slug}&subcategory=${sub.slug}`}
                className="group -mx-3 flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-[#475569] transition-all duration-200 ease-out hover:bg-[#F8F1F4] hover:text-[var(--gp-acc,#7A2E4A)]"
              >
                <span className="truncate transition-transform duration-200 group-hover:translate-x-0.5">{sub.name}</span>
                <WsIcon name="chevron" className="h-4 w-4 shrink-0 -translate-x-1 text-[var(--gp-acc,#7A2E4A)] opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        )}

        <Link
          href={`/wholesale/products?category=${active.slug}`}
          className="group/promo mt-6 flex min-h-[188px] overflow-hidden rounded-2xl bg-gradient-to-br from-[#F7F1F4] via-[#F4F4F5] to-[#EEF0F3] ring-1 ring-[#ece4ea] transition-shadow duration-300 hover:shadow-[0_12px_30px_-10px_rgba(122,46,74,0.25)]"
        >
          <div className="flex min-w-0 flex-1 flex-col justify-center px-8 py-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--gp-acc,#7A2E4A)]">{promo.eyebrow}</p>
            <p className="mt-2 text-[1.65rem] font-extrabold leading-tight text-[#1F2937]">{promo.title}</p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#64748B]">{promo.text}</p>
            <span className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-[#1A1A1F] px-5 py-2.5 text-sm font-bold text-white transition-colors duration-200 group-hover/promo:bg-[var(--gp-acc,#7A2E4A)]">
              {shopLabel}
              <WsIcon name="arrow" className="h-4 w-4 transition-transform duration-200 group-hover/promo:translate-x-1" />
            </span>
          </div>
          {active.imageUrl && (
            <div className="relative hidden w-[46%] overflow-hidden sm:block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={active.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover/promo:scale-105" />
            </div>
          )}
        </Link>
      </div>
    </div>
  );
}
