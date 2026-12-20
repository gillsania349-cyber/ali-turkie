'use client';

import { tCategory, tCondition, tType } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { SwapWants, Taxonomy } from '@/lib/social2/types';

/** "What do I accept in return?" for swap listings. */
export function WantsEditor({ value, onChange, tax, sameCategory }: { value: SwapWants; onChange: (w: SwapWants) => void; tax: Taxonomy | undefined; sameCategory?: string | null }) {
  const { t, locale } = useT();
  const any = value.any !== false && !value.categories?.length && !value.types?.length && !value.sizes?.length && !value.min && !value.max && !value.min_condition;
  const cats = value.categories ?? [];
  const types = value.types ?? [];
  const sizes = value.sizes ?? [];
  const typeOptions = cats.flatMap((c) => (tax?.type_tree[c] ?? []).flatMap(([, list]) => list));
  const sizeOptions = cats.includes('Ayakkabı') ? tax?.sizes['Ayakkabı'] ?? [] : cats.includes('Giyim') ? tax?.sizes['Giyim'] ?? [] : [];
  const toggle = (k: 'categories' | 'types' | 'sizes', v: string) => {
    const cur = value[k] ?? [];
    onChange({ ...value, any: false, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };
  return (
    <div className="g-wants">
      <div className="g-chips">
        <button type="button" className={`g-chip ${any ? 'on' : ''}`} onClick={() => onChange({ any: true })}>
          {t('Open to anything', 'Her şeye açığım')}
        </button>
        {sameCategory && (
          <button type="button" className="g-chip" onClick={() => onChange({ any: false, categories: [sameCategory] })}>
            {t('Same category', 'Aynı kategoriden')}
          </button>
        )}
      </div>
      <div className="g-field">
        <span className="g-label">{t('Categories', 'Kategoriler')}</span>
        <div className="g-chips">
          {(tax?.categories ?? []).map((c) => (
            <button type="button" key={c} className={`g-chip ${cats.includes(c) ? 'on' : ''}`} onClick={() => toggle('categories', c)}>
              {tCategory(c, locale)}
            </button>
          ))}
        </div>
      </div>
      {typeOptions.length > 0 && (
        <div className="g-field">
          <span className="g-label">{t('Types (optional)', 'Türler (isteğe bağlı)')}</span>
          <div className="g-chips">
            {typeOptions.map((x) => (
              <button type="button" key={x} className={`g-chip ${types.includes(x) ? 'on' : ''}`} onClick={() => toggle('types', x)}>
                {tType(x, locale)}
              </button>
            ))}
          </div>
        </div>
      )}
      {sizeOptions.length > 0 && (
        <div className="g-field">
          <span className="g-label">{t('Size (optional)', 'Beden / numara (isteğe bağlı)')}</span>
          <div className="g-chips">
            {sizeOptions.map((x) => (
              <button type="button" key={x} className={`g-chip ${sizes.includes(x) ? 'on' : ''}`} onClick={() => toggle('sizes', x)}>
                {x}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="g-grid-2">
        <div className="g-field">
          <span className="g-label">{t('Min value', 'En düşük değer')}</span>
          <div className="g-input-wrap">
            <span className="g-input-affix">₺</span>
            <input className="g-input affixed" inputMode="numeric" value={value.min ?? ''} onChange={(e) => onChange({ ...value, any: false, min: e.target.value ? Number(e.target.value.replace(/\D/g, '')) : null })} />
          </div>
        </div>
        <div className="g-field">
          <span className="g-label">{t('Max value', 'En yüksek değer')}</span>
          <div className="g-input-wrap">
            <span className="g-input-affix">₺</span>
            <input className="g-input affixed" inputMode="numeric" value={value.max ?? ''} onChange={(e) => onChange({ ...value, any: false, max: e.target.value ? Number(e.target.value.replace(/\D/g, '')) : null })} />
          </div>
        </div>
      </div>
      <div className="g-field">
        <span className="g-label">{t('Lowest condition', 'En az durum')}</span>
        <select className="g-select" value={value.min_condition ?? ''} onChange={(e) => onChange({ ...value, any: false, min_condition: e.target.value || null })}>
          <option value="">{t('Any', 'Fark etmez')}</option>
          {(tax?.conditions ?? []).map((c) => (
            <option key={c} value={c}>
              {tCondition(c, locale)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
