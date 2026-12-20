export const SOCIAL_AVATAR_PLACEHOLDER = '/social-avatar-placeholder.svg';

export function resolveSocialAvatar(value?: string | null): string {
  const trimmed = String(value ?? '').trim();
  return trimmed || SOCIAL_AVATAR_PLACEHOLDER;
}
