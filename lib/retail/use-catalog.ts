'use client';

import { useEffect, useState } from 'react';
import type { DemoProduct } from '@/lib/retail/occasions';
import { fetchRetailCatalog } from '@/lib/retail/map-api-product';

/* One load per page visit, shared by every retail component that needs the catalogue. */
let cache: DemoProduct[] | null = null;
let pending: Promise<DemoProduct[]> | null = null;

function load() {
  if (cache) return Promise.resolve(cache);
  pending ??= fetchRetailCatalog({ limit: '100' }).then((list) => {
    cache = list;
    pending = null;
    return list;
  });
  return pending;
}

/** The shop's real retail products; `loaded` is false until the first answer arrives. */
export function useRetailCatalog() {
  const [products, setProducts] = useState<DemoProduct[]>(cache ?? []);
  const [loaded, setLoaded] = useState(cache !== null);
  useEffect(() => {
    if (cache) return;
    let alive = true;
    void load().then((list) => {
      if (!alive) return;
      setProducts(list);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  return { products, loaded };
}
