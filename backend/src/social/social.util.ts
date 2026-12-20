/** Shared helpers for the social section: locations, distances, contact masking, text folding. */

/** Neighbourhood centres: [lat, lng, city, Istanbul side (A = Asian, E = European)]. */
export const LOCATIONS: Record<string, [number, number, string, ('A' | 'E')?]> = {
  Üsküdar: [41.0255, 29.015, 'İstanbul', 'A'],
  Kuzguncuk: [41.0365, 29.0315, 'İstanbul', 'A'],
  Acıbadem: [41.0045, 29.044, 'İstanbul', 'A'],
  Kadıköy: [40.9906, 29.0254, 'İstanbul', 'A'],
  Moda: [40.981, 29.024, 'İstanbul', 'A'],
  Ataşehir: [40.9923, 29.1244, 'İstanbul', 'A'],
  Ümraniye: [41.0165, 29.124, 'İstanbul', 'A'],
  Maltepe: [40.9356, 29.1306, 'İstanbul', 'A'],
  Kartal: [40.889, 29.189, 'İstanbul', 'A'],
  Pendik: [40.877, 29.235, 'İstanbul', 'A'],
  Beykoz: [41.133, 29.095, 'İstanbul', 'A'],
  Beşiktaş: [41.0422, 29.0067, 'İstanbul', 'E'],
  Karaköy: [41.0243, 28.9744, 'İstanbul', 'E'],
  Cihangir: [41.0316, 28.983, 'İstanbul', 'E'],
  Beyoğlu: [41.0369, 28.985, 'İstanbul', 'E'],
  Nişantaşı: [41.051, 28.993, 'İstanbul', 'E'],
  Şişli: [41.0602, 28.9877, 'İstanbul', 'E'],
  Gedikpaşa: [41.008, 28.969, 'İstanbul', 'E'],
  Fatih: [41.019, 28.94, 'İstanbul', 'E'],
  Sarıyer: [41.168, 29.057, 'İstanbul', 'E'],
  Bakırköy: [40.979, 28.872, 'İstanbul', 'E'],
  Beylikdüzü: [40.982, 28.64, 'İstanbul', 'E'],
  Çankaya: [39.918, 32.86, 'Ankara'],
  Keçiören: [39.98, 32.865, 'Ankara'],
  Yenimahalle: [39.968, 32.81, 'Ankara'],
  Alsancak: [38.438, 27.143, 'İzmir'],
  Karşıyaka: [38.46, 27.11, 'İzmir'],
  Bornova: [38.462, 27.216, 'İzmir'],
  Nilüfer: [40.213, 28.98, 'Bursa'],
  Osmangazi: [40.195, 29.06, 'Bursa'],
  Muratpaşa: [36.885, 30.705, 'Antalya'],
  Konyaaltı: [36.88, 30.64, 'Antalya'],
};

/** Busy public spots suggested for hand-delivery meet-ups. */
export const MEET_SPOTS: Record<string, string[]> = {
  Üsküdar: ['Üsküdar Meydanı', 'Üsküdar Marmaray çıkışı', 'Capitol AVM girişi'],
  Kadıköy: ['Kadıköy İskelesi', 'Altıyol Boğa heykeli', 'Kadıköy metro çıkışı'],
  Moda: ['Kadıköy İskelesi', 'Altıyol Boğa heykeli'],
  Acıbadem: ['Akasya AVM girişi'],
  Ataşehir: ['Brandium AVM girişi', 'Ataşehir metro çıkışı'],
  Beşiktaş: ['Beşiktaş İskelesi', 'Beşiktaş Çarşı · Kartal heykeli'],
  Karaköy: ['Karaköy İskelesi', 'Karaköy tramvay durağı'],
  Bakırköy: ['Bakırköy İskelesi', 'Bakırköy Marmaray çıkışı'],
  Şişli: ['Cevahir AVM girişi', 'Şişli metro çıkışı'],
  Çankaya: ['Kızılay Güvenpark', 'Kızılay metro çıkışı'],
  Alsancak: ['Alsancak Garı önü', 'Kordon · Gündoğdu Meydanı'],
  Nilüfer: ['Nilüfer Belediyesi önü'],
};

export function locationOf(district?: string | null) {
  if (!district) return null;
  const hit = LOCATIONS[district];
  if (!hit) return null;
  return { district, lat: hit[0], lng: hit[1], city: hit[2], side: hit[3] ?? null };
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/**
 * Approximate distance between two neighbourhoods. Returns null when either
 * side is unknown or the cities differ (then only the city is shown).
 */
export function distanceBetween(from?: string | null, to?: string | null) {
  const a = locationOf(from);
  const b = locationOf(to);
  if (!a || !b) return null;
  if (a.city !== b.city) return { km: null, sameCity: false, otherSide: false, city: b.city };
  const km = Math.max(1, Math.round(haversineKm(a, b)));
  return {
    km,
    sameCity: true,
    otherSide: Boolean(a.side && b.side && a.side !== b.side),
    city: b.city,
  };
}

/** Folds Turkish characters so "canta" matches "çanta". */
export function fold(text: string) {
  return (text || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/i̇/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u');
}

const PHONE_RE = /(\+?90[\s-]?)?0?\s?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/g;
const IBAN_RE = /\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b/gi;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const OFFSITE_RE = /\b(iban|havale|eft|whatsapp|wp'?den|elden nakit|nakit öde|kapıda öde|papara|western union|bank transfer|pay outside)\b/i;

export type ContactFlags = { phone: boolean; iban: boolean; email: boolean; offsite: boolean };

export function contactFlags(text: string): ContactFlags {
  const t = text || '';
  return {
    phone: new RegExp(PHONE_RE.source).test(t),
    iban: new RegExp(IBAN_RE.source, 'i').test(t),
    email: new RegExp(EMAIL_RE.source, 'i').test(t),
    offsite: OFFSITE_RE.test(t),
  };
}

export function hasContact(text: string) {
  const f = contactFlags(text);
  return f.phone || f.iban || f.email;
}

/** Turns "Ece Yıldız" into "Ece Y." (how buyers and askers are shown). */
export function shortName(full?: string | null) {
  const parts = (full || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Kullanıcı';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toLocaleUpperCase('tr-TR')}.`;
}

export function slugifyUsername(input: string) {
  const base = fold(input)
    .replace(/[^a-z0-9._]+/g, '')
    .replace(/^[._]+|[._]+$/g, '')
    .slice(0, 24);
  return base || 'user';
}

export function orderNo() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `GPS-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export const COMMISSION_RATE = 0.1;
export const SHIPPING_FEE = 49.9;
export const FREE_SHIPPING_FROM = 1500;
