'use client';

import { useState, useEffect } from 'react';
import { brandApi, publicCategoriesApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

export interface CategorySubcategory {
  id: string;
  name: string;
  slug: string;
  isActive?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  displayOrder: number;
  imageUrl?: string;
  /** Color names marked as luxury for this category (extra pack pricing). */
  luxuryColors?: Array<{ name: string; value?: string }>;
  subcategories?: CategorySubcategory[];
}

export function useCategories(includeInactive = false) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = tokenStorage.getAccessToken();
        let data: Category[] | null = null;

        if (token) {
          try {
            const rows = await brandApi.getCategories(token, includeInactive);
            if (Array.isArray(rows) && rows.length > 0) {
              data = rows as Category[];
            }
          } catch {
            data = null;
          }
        }

        const needsPublicSubs =
          !data ||
          !data.some((c) => Array.isArray(c.subcategories) && c.subcategories.length > 0);

        if (needsPublicSubs) {
          const rows = await publicCategoriesApi.getAllCategories();
          if (!Array.isArray(rows)) throw new Error('Invalid categories response');
          const mapLuxury = (row: any) =>
            Array.isArray(row.luxuryColors)
              ? row.luxuryColors
              : Array.isArray(row.luxury_colors)
                ? row.luxury_colors.map((c: any) =>
                    typeof c === 'string' ? { name: c } : { name: String(c?.name || ''), value: c?.value },
                  )
                : [];
          const publicMapped: Category[] = (rows as any[]).map((row) => ({
            id: row.id,
            name: row.name,
            slug: row.slug,
            isActive: row.isActive !== false && row.is_active !== false,
            displayOrder: Number(row.displayOrder ?? row.display_order ?? 0),
            imageUrl: row.imageUrl || row.image_url,
            luxuryColors: mapLuxury(row)
              .map((c: any) => (typeof c === 'string' ? { name: c } : { name: String(c?.name || ''), value: c?.value }))
              .filter((c: { name: string }) => c.name.trim()),
            subcategories: Array.isArray(row.subcategories)
              ? row.subcategories.map((s: any) => ({
                  id: s.id,
                  name: s.name,
                  slug: s.slug,
                  isActive: s.isActive !== false && s.is_active !== false,
                }))
              : [],
          }));

          if (!data) {
            data = publicMapped;
          } else {
            const byId = new Map(publicMapped.map((c) => [c.id, c]));
            data = data.map((c) => {
              const pub = byId.get(c.id);
              if (!pub) return c;
              return {
                ...c,
                luxuryColors:
                  Array.isArray(c.luxuryColors) && c.luxuryColors.length > 0
                    ? c.luxuryColors
                    : pub.luxuryColors || [],
                subcategories:
                  Array.isArray(c.subcategories) && c.subcategories.length > 0
                    ? c.subcategories
                    : pub.subcategories || [],
              };
            });
          }
        }

        setCategories(data ?? []);
        setError(null);
      } catch (err: any) {
        console.error('Unexpected error fetching categories:', err);
        setError(err?.message || 'Failed to fetch categories');
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, [includeInactive]);

  return { categories, loading, error };
}
