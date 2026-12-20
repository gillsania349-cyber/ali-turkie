'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { useUi } from '@/components/i18n/UiText';
import {
  fetchCategories,
  selectCategoriesFor,
  shouldFetchCategoriesFor,
} from '@/store/slices/categoriesSlice';

const img = (id: string) => `https://images.unsplash.com/${id}?w=200&q=80&auto=format&fit=crop`;

/**
 * Homepage shortcuts. Each circle links to the first category / subcategory slug that exists
 * in the catalogue, so adding e.g. a "heels" subcategory in admin makes the circle precise.
 */
const CIRCLES: Array<{ en: string; tr: string; img: string; categories: string[]; subcategories: string[] }> = [
  { en: 'Sneakers', tr: 'Sneaker', img: img('photo-1600185365926-3a2ce3cdb9eb'), categories: ['footwear'], subcategories: ['sneakers', 'sport-shoes-sneakers'] },
  { en: 'Sports & Running', tr: 'Spor & Koşu', img: img('photo-1562183241-b937e95585b6'), categories: ['footwear'], subcategories: ['sports-running', 'sport-shoes-sneakers'] },
  { en: 'Casual', tr: 'Günlük', img: img('photo-1784236404723-bc958ead7dd5'), categories: ['footwear'], subcategories: ['casual'] },
  { en: 'Classic & Formal', tr: 'Klasik & Resmi', img: img('photo-1552422554-0d5af0c79fc6'), categories: ['footwear'], subcategories: ['classic-formal', 'classic'] },
  { en: 'Loafers & Flats', tr: 'Loafer & Babet', img: img('photo-1775297832774-9eb647970c68'), categories: ['footwear'], subcategories: ['loafers-flats', 'classic'] },
  { en: 'Heels', tr: 'Topuklu', img: img('photo-1535043934128-cf0b28d52f95'), categories: ['footwear'], subcategories: ['heels', 'womens-footwear'] },
  { en: 'Boots', tr: 'Bot', img: img('photo-1534233650908-b471f2350922'), categories: ['footwear'], subcategories: ['boots', 'ankle-boots'] },
  { en: 'Tall Boots', tr: 'Çizme', img: img('photo-1763661300203-aa3e2702f510'), categories: ['footwear'], subcategories: ['tall-boots', 'boots'] },
  { en: 'Outdoor & Hiking', tr: 'Outdoor & Doğa', img: img('photo-1600100315778-850119b19220'), categories: ['footwear'], subcategories: ['outdoor-hiking', 'outdoor-trekking'] },
  { en: 'Sandals', tr: 'Sandalet', img: img('photo-1596523027665-9da35ced2388'), categories: ['footwear'], subcategories: ['sandals'] },
  { en: 'Slippers & Slides', tr: 'Terlik', img: img('photo-1603487742131-4160ec999306'), categories: ['footwear'], subcategories: ['slippers-slides', 'slippers'] },
  { en: 'Beauty', tr: 'Güzellik', img: img('photo-1586495777744-4413f21062fa'), categories: ['beauty', 'beauty-cosmetics'], subcategories: [] },
  { en: 'Clothing', tr: 'Giyim', img: img('photo-1581655353564-df123a1eb820'), categories: ['clothing', 'fashion'], subcategories: [] },
];

export default function CategorySlider() {
  const ui = useUi();
  const dispatch = useAppDispatch();
  const categories = useAppSelector(selectCategoriesFor('wholesale'));
  const shouldFetch = useAppSelector(shouldFetchCategoriesFor('wholesale'));

  useEffect(() => {
    if (shouldFetch) dispatch(fetchCategories('wholesale'));
  }, [dispatch, shouldFetch]);

  const hrefFor = (circle: (typeof CIRCLES)[number]) => {
    const category = circle.categories.map((slug) => categories.find((c) => c.slug === slug)).find(Boolean);
    const categorySlug = category?.slug || circle.categories[0];
    const sub = circle.subcategories
      .map((slug) => category?.subcategories?.find((s) => s.slug === slug))
      .find(Boolean);
    const params = new URLSearchParams({ category: categorySlug });
    if (sub) params.set('subcategoryId', sub.id);
    return `/wholesale/products?${params}`;
  };

  return (
    <>
      <div className="ws-sec-hdr">
        <Link href="/wholesale/products" className="ws-sec-ttl">
          <span className="material-symbols-outlined">grid_view</span>
          {ui('Shop by category', 'Kategoriye Göre Alışveriş')}
        </Link>
        <Link href="/wholesale/products" className="ws-sec-more">
          {ui('View all', 'Tümünü gör')}
        </Link>
      </div>
      <nav
        aria-label={ui('Categories', 'Kategoriler')}
        className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:justify-between"
      >
        {CIRCLES.map((circle) => (
          <Link
            key={circle.en}
            href={hrefFor(circle)}
            className="group flex w-[72px] shrink-0 snap-start flex-col items-center gap-2 text-center"
          >
            <span className="block h-16 w-16 overflow-hidden rounded-full border border-[#E2E8F0] bg-[#F1F5F9] transition-shadow group-hover:shadow-[0_0_0_2px_#0F172A]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={circle.img} alt="" loading="lazy" className="h-full w-full object-cover" />
            </span>
            <span className="text-[11px] font-semibold leading-tight text-[#0F172A]">{ui(circle.en, circle.tr)}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
