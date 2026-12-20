import { NextResponse } from 'next/server';
import { translateCatalogTexts } from '@/lib/i18n/translate-catalog';
import type { SiteLocale } from '@/lib/i18n/messages';

export async function POST(request: Request) {
  let body: { texts?: unknown; target?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ translations: {} }, { status: 400 });
  }

  const target: SiteLocale = body.target === 'tr' ? 'tr' : 'en';
  const texts = Array.isArray(body.texts)
    ? body.texts.filter((item): item is string => typeof item === 'string')
    : [];

  const translations = await translateCatalogTexts(texts, target);
  return NextResponse.json({ translations });
}
