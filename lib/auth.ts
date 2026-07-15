import { cookies } from 'next/headers';
import { createSessionToken, hashSessionToken } from './security';
import { createSession, deleteSession, getUserBySession } from './store';
import type { User } from '@/types';

const SESSION_COOKIE = 'promises_session_v2';
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export async function createAuthenticatedSession(userId: string): Promise<void> {
  const token = createSessionToken();
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  await createSession(hashSessionToken(token), userId, expiresAt);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(expiresAt),
  });
}

export async function destroyAuthenticatedSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(hashSessionToken(token));
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getUserBySession(hashSessionToken(token));
}

export async function requireCurrentUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new Error('AUTH_REQUIRED');
  return user;
}
