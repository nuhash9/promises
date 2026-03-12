'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import {
  getUserByUsername,
  getUserById,
  createUser,
  getUsers,
  getPromisesByUserId,
  createPromise as createPromiseInStore,
  acceptPromise as acceptPromiseInStore,
  declinePromise as declinePromiseInStore,
  cancelPromise as cancelPromiseInStore,
  markPromiseKept as markPromiseKeptInStore,
  markPromiseBroken as markPromiseBrokenInStore,
  acceptBrokenPromise as acceptBrokenPromiseInStore,
  disputePromise as disputePromiseInStore,
} from './store';

const SESSION_COOKIE = 'promises_session';

// Auth actions
export async function login(username: string): Promise<{ success: boolean; error?: string }> {
  const user = getUserByUsername(username);
  
  if (!user) {
    return { success: false, error: 'User not found. Try signing up instead.' };
  }
  
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, user.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 1 week
  });
  
  revalidatePath('/');
  return { success: true };
}

export async function register(username: string): Promise<{ success: boolean; error?: string }> {
  if (username.length < 3) {
    return { success: false, error: 'Username must be at least 3 characters' };
  }
  
  const existing = getUserByUsername(username);
  if (existing) {
    return { success: false, error: 'Username already taken. Try signing in.' };
  }
  
  const user = createUser(username);
  
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, user.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
  });
  
  revalidatePath('/');
  return { success: true };
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  revalidatePath('/');
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE)?.value;
  
  if (!sessionId) return null;
  
  return getUserById(sessionId) || null;
}

// Data fetching (can be called from server components)
export async function fetchUsers() {
  return getUsers();
}

export async function fetchUserPromises(userId: string) {
  return getPromisesByUserId(userId);
}

export async function fetchUserById(userId: string) {
  return getUserById(userId);
}

// Promise actions
export async function createPromise(
  promiseeId: string,
  description: string,
  stake: number,
  deadline: number
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  
  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }
  
  if (promiseeId === user.id) {
    return { success: false, error: 'You cannot make a promise to yourself' };
  }
  
  if (!description.trim()) {
    return { success: false, error: 'Please enter what you\'re promising' };
  }
  
  if (stake < 1) {
    return { success: false, error: 'Stake must be at least 1 trust' };
  }

  if (!Number.isFinite(deadline)) {
    return { success: false, error: 'Please choose a valid deadline' };
  }

  if (deadline <= Date.now()) {
    return { success: false, error: 'Deadline must be in the future' };
  }
  
  if (user.trust < stake) {
    return { success: false, error: 'You don\'t have enough trust' };
  }
  
  createPromiseInStore(user.id, promiseeId, description.trim(), stake, deadline);
  
  revalidatePath('/');
  return { success: true };
}

export async function acceptPromise(promiseId: string): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  
  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }
  
  const result = acceptPromiseInStore(promiseId, user.id);
  
  if (!result) {
    return { success: false, error: 'Cannot accept this promise' };
  }
  
  revalidatePath('/');
  return { success: true };
}

export async function declinePromise(promiseId: string): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  
  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }
  
  const result = declinePromiseInStore(promiseId, user.id);
  
  if (!result) {
    return { success: false, error: 'Cannot decline this promise' };
  }
  
  revalidatePath('/');
  return { success: true };
}

export async function cancelPromise(promiseId: string): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  
  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }
  
  const result = cancelPromiseInStore(promiseId, user.id);
  
  if (!result) {
    return { success: false, error: 'Cannot cancel this promise' };
  }
  
  revalidatePath('/');
  return { success: true };
}

export async function markPromiseKept(
  promiseId: string
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  
  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }
  
  const result = markPromiseKeptInStore(promiseId, user.id);
  
  if (!result) {
    return { success: false, error: 'Cannot mark this promise as kept' };
  }
  
  revalidatePath('/');
  return { success: true };
}

export async function markPromiseBroken(
  promiseId: string
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();

  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }

  const result = markPromiseBrokenInStore(promiseId, user.id);

  if (!result) {
    return {
      success: false,
      error: 'You can only mark a promise broken after its deadline passes',
    };
  }

  revalidatePath('/');
  return { success: true };
}

export async function acceptBrokenPromise(
  promiseId: string
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();

  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }

  const result = acceptBrokenPromiseInStore(promiseId, user.id);

  if (!result) {
    return { success: false, error: 'Cannot accept this broken ruling' };
  }

  revalidatePath('/');
  return { success: true };
}

export async function disputePromise(
  promiseId: string
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();

  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }

  const result = disputePromiseInStore(promiseId, user.id);

  if (!result) {
    return { success: false, error: 'Cannot dispute this ruling' };
  }

  revalidatePath('/');
  return { success: true };
}
