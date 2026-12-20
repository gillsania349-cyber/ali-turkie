import { tokenStorage } from '@/lib/auth';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

/** JSON call to the admin API with the signed-in admin's token; throws the server's message. */
export async function adminFetch<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}`,
    },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { message?: string | string[] })?.message;
    throw new Error(res.status === 403 ? 'Admin access required.' : Array.isArray(msg) ? msg.join(', ') : msg || `Request failed (${res.status}).`);
  }
  return data as T;
}
