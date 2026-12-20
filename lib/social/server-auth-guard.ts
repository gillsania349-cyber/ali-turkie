import { redirect } from 'next/navigation';
import { socialServerApi } from '@/lib/social/server-api';
import type { SocialProfileResponse } from '@/lib/social/types';
import { buildSocialLoginPath, sanitizeSocialRedirectPath } from '@/lib/social/auth-redirect';

export async function requireSocialAuthServer(
  redirectPath: string,
): Promise<SocialProfileResponse> {
  const safeRedirectPath = sanitizeSocialRedirectPath(redirectPath);
  const profile = await socialServerApi.getMyProfile();

  if (!profile?.profile?.user_id) {
    redirect(buildSocialLoginPath(safeRedirectPath));
  }

  return profile;
}
