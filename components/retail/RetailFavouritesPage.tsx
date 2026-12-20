'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { type DemoProduct } from '@/lib/retail/occasions';
import { loadFavs, subscribeFavs } from '@/lib/retail/favs';
import { useRetailCatalog } from '@/lib/retail/use-catalog';
import { useAuth } from '@/contexts/AuthContext';
import DemoProductCard from '@/components/retail/DemoProductCard';

export default function RetailFavouritesPage() {
  /* null until mounted: the list is read from the browser (synced with the account when signed in) */
  const [ids, setIds] = useState<string[] | null>(null);
  const { products: catalog, loaded } = useRetailCatalog();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const sync = () => setIds(loadFavs());
    sync();
    return subscribeFavs(sync);
  }, []);

  // Products that are no longer on sale simply drop out of the list.
  const list = (ids || [])
    .map((id) => catalog.find((p) => p.id === id || p.slug === id))
    .filter((p): p is DemoProduct => !!p);

  return (
    <main id="main" className="gp-page gp-favs-page">
      <div className="gp-pg-hdr">
        <div className="crumbs">
          <Link href="/retail">Home</Link> / Favourites
        </div>
        <h1>Favourites</h1>
        <p>{list.length ? `${list.length} ${list.length === 1 ? 'saved product' : 'saved products'}` : ''}</p>
      </div>
      <section className="gp-sec">
        {ids === null || !loaded ? null : list.length ? (
          <>
            {!isAuthenticated && (
              <p className="fav-note">
                Saved in this browser only. <Link href="/auth/login?redirect=/retail/favourites">Sign in</Link> to keep your favourites on your account.
              </p>
            )}
            <div className="gp-grid-cards">
              {list.map((p) => (
                <DemoProductCard key={p.id} product={p} />
              ))}
            </div>
          </>
        ) : (
          <div className="fav-empty">
            <h2>No favourites yet</h2>
            <p>
              Tap ♡ on any product to save it here
              {isAuthenticated ? ' — it’s kept on your account.' : '. Sign in to keep your list on any device.'}
            </p>
            <Link className="gp-btn-dark" href="/retail/products">
              Explore products
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
