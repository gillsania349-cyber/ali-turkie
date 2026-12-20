const SOCIAL_DEFAULT_REDIRECT = '/social';
const LOGIN_PATH = '/auth/login';

function isSafeRelativePath(value: string): boolean {
  if (!value.startsWith('/')) return false;
  if (value.startsWith('//')) return false;
  if (value.includes('://')) return false;
  return true;
}

function normalizePath(value: string): string | null {
  try {
    const parsed = new URL(value, 'http://localhost');
    const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    return isSafeRelativePath(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

export function sanitizeRedirectPath(
  redirectPath: string | null | undefined,
  fallback: string,
): string {
  const trimmed = String(redirectPath ?? '').trim();
  if (!trimmed) return fallback;
  if (!isSafeRelativePath(trimmed)) return fallback;
  return normalizePath(trimmed) ?? fallback;
}

export function isSocialPath(path: string): boolean {
  return /^\/social(?:\/|\?|#|$)/.test(path);
}

export function sanitizeSocialRedirectPath(
  redirectPath: string | null | undefined,
  fallback = SOCIAL_DEFAULT_REDIRECT,
): string {
  const sanitized = sanitizeRedirectPath(redirectPath, fallback);
  return isSocialPath(sanitized) ? sanitized : fallback;
}

export function buildLoginPathWithRedirect(redirectPath: string): string {
  return `${LOGIN_PATH}?redirect=${encodeURIComponent(redirectPath)}`;
}

export function buildSocialLoginPath(redirectPath: string | null | undefined): string {
  return buildLoginPathWithRedirect(sanitizeSocialRedirectPath(redirectPath));
}

export function getClientSocialRedirectPath(): string {
  if (typeof window === 'undefined') return SOCIAL_DEFAULT_REDIRECT;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  return sanitizeSocialRedirectPath(current);
}

export function getClientSocialLoginPath(): string {
  return buildSocialLoginPath(getClientSocialRedirectPath());
}
