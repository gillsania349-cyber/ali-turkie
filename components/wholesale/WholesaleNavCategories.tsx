'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useUi } from '@/components/i18n/UiText';
import { categoryIcon } from '@/components/wholesale/category-icon';
import WsIcon from '@/components/wholesale/WsIcon';

type NavCategory = {
  id?: string;
  name: string;
  slug: string;
  subcategories?: Array<{ id: string; name: string }>;
};

/**
 * Main categories (Fashion, Beauty, Footwear…) in the navbar. Hovering one opens a
 * small panel with its subcategories; keyboard focus opens it too.
 */
export default function WholesaleNavCategories({ categories }: { categories: NavCategory[] }) {
  const ui = useUi();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentCat = pathname?.startsWith('/wholesale/products') ? searchParams?.get('category') : null;

  if (!categories.length) return null;

  return (
    <div className="ws-navcats" role="list">
      {categories.slice(0, 5).map((cat) => {
        const subs = cat.subcategories || [];
        const active = currentCat === cat.slug;
        return (
          <div key={cat.slug} className={`ws-navcat${active ? ' is-active' : ''}`} role="listitem">
            <Link
              href={`/wholesale/products?category=${cat.slug}`}
              className="ws-navcat-btn"
              aria-haspopup={subs.length ? 'true' : undefined}
              aria-current={active ? 'page' : undefined}
            >
              <TranslatedText text={cat.name} />
              {subs.length ? (
                <svg className="ws-navcat-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
            </Link>

            {subs.length ? (
              <div className="ws-navcat-panel">
                <div className="ws-navcat-card">
                  <div className="ws-navcat-head">
                    <span className="ws-navcat-ico">
                      <WsIcon name={categoryIcon(cat.name)} />
                    </span>
                    <div className="min-w-0">
                      <b>
                        <TranslatedText text={cat.name} />
                      </b>
                      <span>
                        {subs.length} {ui('subcategories', 'alt kategori')}
                      </span>
                    </div>
                  </div>
                  <ul className={`ws-navcat-subs${subs.length > 6 ? ' is-two-col' : ''}`}>
                    {subs.map((sub) => (
                      <li key={sub.id}>
                        <Link href={`/wholesale/products?category=${cat.slug}&subcategoryId=${sub.id}`}>
                          <TranslatedText text={sub.name} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link href={`/wholesale/products?category=${cat.slug}`} className="ws-navcat-all">
                    <span>
                      {ui('Shop all', 'Tümünü gör')} <TranslatedText text={cat.name} />
                    </span>
                    <WsIcon name="arrow" />
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
