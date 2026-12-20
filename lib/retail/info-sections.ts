export type InfoSection = { title: string; items: string[] };

export function emptyInfoSection(): InfoSection {
  return { title: '', items: [''] };
}

/** Drop blank titles/items before save; keep sections that have either. */
export function sanitizeInfoSections(sections: InfoSection[]): InfoSection[] {
  return sections
    .map((s) => ({
      title: String(s.title || '').trim(),
      items: (Array.isArray(s.items) ? s.items : [])
        .map((item) => String(item || '').trim())
        .filter(Boolean),
    }))
    .filter((s) => s.title || s.items.length > 0);
}

export function parseInfoSections(raw: unknown): InfoSection[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((s: any) => ({
    title: String(s?.title || ''),
    items: Array.isArray(s?.items) ? s.items.map((i: any) => String(i ?? '')) : [''],
  }));
}
