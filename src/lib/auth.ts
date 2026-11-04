import { cookies } from 'next/headers';
import { prisma } from './db';

export const SESSION_COOKIE_NAME = 'ecoprev_session';
export const SB_TOKEN_COOKIE_NAME = 'ecoprev_sb_token';

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const sessionUserId = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!sessionUserId) {
      return null;
    }
    const user = await prisma.user.findUnique({
      where: { id: sessionUserId }
    });
    return user;
  } catch {
    return null;
  }
}

export async function setSession(userId: string, accessToken?: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, userId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7 // 7 days
  });

  if (accessToken) {
    cookieStore.set(SB_TOKEN_COOKIE_NAME, accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 2 // 2 hours
    });
  }
}

export async function getAccessToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get(SB_TOKEN_COOKIE_NAME)?.value || null;
  } catch {
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(SB_TOKEN_COOKIE_NAME);
}
