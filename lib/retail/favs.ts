/**
 * Favourites — product ids. Kept in localStorage (key `gp_favs`) so guests can save too; when the
 * shopper is signed in, the list also lives on their account and follows them to any device.
 * Every change fires a `gp-favs-changed` event so the navbar badge and the Favourites page update live.
 */
import { tokenStorage } from '@/lib/auth';

export const FAV_KEY = 'gp_favs';
export const FAVS_EVENT = 'gp-favs-changed';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const isProductId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export function loadFavs(): string[] {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeLocal(ids: string[]) {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(ids));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(FAVS_EVENT));
}

function account(method: 'PUT' | 'DELETE', id: string) {
  const token = tokenStorage.getAccessToken();
  if (!token || !isProductId(id)) return;
  void fetch(`${API_URL}/retail/favourites/${id}`, { method, headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
}

export function saveFavs(ids: string[]) {
  const before = new Set(loadFavs());
  const after = new Set(ids);
  writeLocal(ids);
  // Signed in: mirror the change on the account.
  for (const id of after) if (!before.has(id)) account('PUT', id);
  for (const id of before) if (!after.has(id)) account('DELETE', id);
}

/**
 * After sign-in: favourites saved in this browser are added to the account, and the account's
 * list (possibly saved on another device) becomes the local list.
 */
export async function syncFavsWithAccount() {
  const token = tokenStorage.getAccessToken();
  if (!token) return;
  try {
    const res = await fetch(`${API_URL}/retail/favourites`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return;
    const server: string[] = (await res.json()).ids || [];
    const local = loadFavs();
    const missing = local.filter((id) => isProductId(id) && !server.includes(id));
    await Promise.all(
      missing.map((id) => fetch(`${API_URL}/retail/favourites/${id}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` } }).catch(() => null)),
    );
    writeLocal([...new Set([...server, ...missing])]);
  } catch {
    /* offline: keep the local list */
  }
}

/** calls `fn` whenever favourites change in this tab or another tab */
export function subscribeFavs(fn: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === FAV_KEY) fn();
  };
  window.addEventListener(FAVS_EVENT, fn);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(FAVS_EVENT, fn);
    window.removeEventListener('storage', onStorage);
  };
}
