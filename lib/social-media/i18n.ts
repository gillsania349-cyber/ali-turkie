import type { SocialI18nKey, SocialLocale } from "@/lib/social/types";

const FALLBACK_LOCALE: SocialLocale = "en";

const DICTIONARY: Record<SocialLocale, Record<SocialI18nKey, string>> = {
  en: {
    "search.title": "Search",
    "search.subtitle": "Find people, posts, reels, products, and exchange listings.",
    "search.empty": "No matching results yet.",
    "search.error": "Search is temporarily unavailable.",
    "dispute.title": "Dispute",
    "dispute.queue": "Operations queue",
    "dispute.resolve": "Resolve dispute",
    "dispute.reopen": "Reopen dispute",
  },
  tr: {
    "search.title": "Ara",
    "search.subtitle": "Kullanici, gonderi, reels, urun ve takas ilanlari bulun.",
    "search.empty": "Eslesen sonuc bulunamadi.",
    "search.error": "Arama su anda kullanilamiyor.",
    "dispute.title": "Anlasmazlik",
    "dispute.queue": "Operasyon sirasi",
    "dispute.resolve": "Anlasmazligi cozumle",
    "dispute.reopen": "Anlasmazligi yeniden ac",
  },
  de: {
    "search.title": "Suche",
    "search.subtitle": "Finde Nutzer, Posts, Reels, Produkte und Tauschangebote.",
    "search.empty": "Keine passenden Ergebnisse.",
    "search.error": "Suche ist momentan nicht verfuegbar.",
    "dispute.title": "Konflikt",
    "dispute.queue": "Operations-Warteschlange",
    "dispute.resolve": "Konflikt loesen",
    "dispute.reopen": "Konflikt erneut oeffnen",
  },
  es: {
    "search.title": "Buscar",
    "search.subtitle": "Encuentra usuarios, publicaciones, reels, productos e intercambios.",
    "search.empty": "No hay resultados coincidentes.",
    "search.error": "La busqueda no esta disponible temporalmente.",
    "dispute.title": "Disputa",
    "dispute.queue": "Cola de operaciones",
    "dispute.resolve": "Resolver disputa",
    "dispute.reopen": "Reabrir disputa",
  },
};

export function resolveSocialLocale(locale?: string | null): SocialLocale {
  const normalized = String(locale ?? "")
    .trim()
    .toLowerCase() as SocialLocale;
  if (normalized in DICTIONARY) return normalized;
  return FALLBACK_LOCALE;
}

export function tSocial(key: SocialI18nKey, locale?: string | null): string {
  const resolved = resolveSocialLocale(locale);
  return DICTIONARY[resolved][key] ?? DICTIONARY[FALLBACK_LOCALE][key] ?? key;
}

export function formatSocialDate(value: string | Date, locale?: string | null): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const resolved = resolveSocialLocale(locale);
  return new Intl.DateTimeFormat(resolved, {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatSocialCurrency(
  value: number,
  currency = "TRY",
  locale?: string | null,
): string {
  // Single-currency platform (Turkish Lira); legacy USD is treated as TRY.
  const resolvedCurrency =
    !currency || currency.toUpperCase() === "USD" ? "TRY" : currency;
  const resolved = resolveSocialLocale(locale);
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(resolved, {
    style: "currency",
    currency: resolvedCurrency,
    maximumFractionDigits: 2,
  }).format(safeValue);
}
