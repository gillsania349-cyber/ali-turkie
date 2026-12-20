import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const COOKIE_CONFIG = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  // Scope to /social so JWT cookies are not sent on /api/backend requests (HTTP 431).
  path: '/social',
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const accessToken = body?.accessToken as string | undefined;
  const refreshToken = body?.refreshToken as string | undefined;

  if (!accessToken || !refreshToken) {
    return NextResponse.json({ error: 'accessToken and refreshToken are required' }, { status: 400 });
  }

  const cookieStore = await cookies();
  cookieStore.set('access_token', accessToken, {
    ...COOKIE_CONFIG,
    maxAge: 60 * 60 * 24 * 7,
  });
  cookieStore.set('refresh_token', refreshToken, {
    ...COOKIE_CONFIG,
    maxAge: 60 * 60 * 24 * 30,
  });

  return NextResponse.json({ success: true });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.set('access_token', '', { ...COOKIE_CONFIG, maxAge: 0 });
  cookieStore.set('refresh_token', '', { ...COOKIE_CONFIG, maxAge: 0 });
  return NextResponse.json({ success: true });
}

