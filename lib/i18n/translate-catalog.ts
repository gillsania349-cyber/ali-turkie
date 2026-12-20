import type { SiteLocale } from '@/lib/i18n/messages';

const TR_MARKERS =
  /[ğüşıöçĞÜŞİÖÇ]|(?:^|[^a-zğüşıöç])(kadin|kadın|erkek|ayakkab\w*|spor|urun|ürün|toptan|beden|indirim|giyim|aksesuar|siyah|beyaz|deri|ceket|elbise|pantolon|gomlek|gömlek|terlik|sandalet|canta|çanta|parfum|parfüm|makyaj|koli)(?:$|[^a-zğüşıöç])/i;

const EN_MARKERS =
  /\b(the|and|with|for|women|woman|men|man|shoe|shoes|size|new|sale|pack|black|white|blue|red|leather|jacket|dress|shirt|running|sports)\b/i;

const cache = new Map<string, string>();

export function looksTurkish(text: string): boolean {
  return TR_MARKERS.test(text);
}

function textKind(text: string): 'tr' | 'en' | 'unknown' {
  if (looksTurkish(text)) return 'tr';
  if (EN_MARKERS.test(text)) return 'en';
  return 'unknown';
}

export function shouldTranslate(text: string, target: SiteLocale): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 2) return false;
  if (/^[\d\s₺$€.,%+\-/]+$/.test(trimmed)) return false;
  if (/^[A-Z0-9][A-Z0-9\-_.]{1,24}$/.test(trimmed)) return false;
  const kind = textKind(trimmed);
  if (target === 'en') return kind !== 'en';
  return kind === 'en';
}

async function translateOne(text: string, target: SiteLocale): Promise<string> {
  const key = `${target}:${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (!shouldTranslate(text, target)) {
    cache.set(key, text);
    return text;
  }

  const source: SiteLocale = target === 'en' ? 'tr' : 'en';
  const chunk = text.slice(0, 450);
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${source}|${target}`;
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return text;
    const data = (await response.json()) as {
      responseData?: { translatedText?: string };
      responseStatus?: number;
    };
    const translated = data.responseData?.translatedText?.trim();
    if (
      !translated ||
      data.responseStatus !== 200 ||
      /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(translated)
    ) {
      return text;
    }
    const result = text.length > 450 ? `${translated}…` : translated;
    cache.set(key, result);
    return result;
  } catch {
    return text;
  }
}

export async function translateCatalogTexts(
  texts: string[],
  target: SiteLocale,
): Promise<Record<string, string>> {
  const unique = [...new Set(texts.map((t) => t.trim()).filter(Boolean))].slice(0, 20);
  const pairs = await Promise.all(
    unique.map(async (text) => [text, await translateOne(text, target)] as const),
  );
  return Object.fromEntries(pairs);
}
