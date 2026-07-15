'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createAuthenticatedSession, destroyAuthenticatedSession, getCurrentUser } from './auth';
import { fingerprint, hashPassword, verifyPassword } from './security';
import {
  acceptPromiseRecord,
  blockUserRecord,
  cancelPromiseRecord,
  clearRateLimit,
  consumeRateLimit,
  createPromiseRecord,
  createUser,
  declinePromiseRecord,
  getUserAuthByUsername,
  reportPromiseRecord,
  respondToOutcomeRecord,
  saveRepairPlanRecord,
  submitOutcomeRecord,
} from './store';
import {
  createPromiseSchema,
  firstZodError,
  outcomeNoteSchema,
  passwordSchema,
  perspectiveSchema,
  repairPlanSchema,
  reportReasonSchema,
  selfOutcomeSchema,
  usernameSchema,
  validateDueDate,
} from './validation';
import type { ActionResult } from '@/types';

const idSchema = z.string().regex(/^[a-f0-9]{32}$/, 'Invalid promise');

async function authRateKey(username: string): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const agent = requestHeaders.get('user-agent') || 'unknown';
  return fingerprint(`${forwarded}:${agent}:${username}`);
}

export async function login(usernameInput: string, passwordInput: string): Promise<ActionResult> {
  const usernameResult = usernameSchema.safeParse(usernameInput);
  const passwordResult = passwordSchema.safeParse(passwordInput);
  if (!usernameResult.success || !passwordResult.success) {
    return { success: false, error: 'Invalid handle or password' };
  }

  const rateKey = await authRateKey(usernameResult.data);
  if (!(await consumeRateLimit(rateKey))) {
    return { success: false, error: 'Too many attempts. Try again in 15 minutes.' };
  }

  const user = await getUserAuthByUsername(usernameResult.data);
  const valid = user
    ? await verifyPassword(passwordResult.data, user.passwordSalt, user.passwordHash)
    : await verifyPassword(passwordResult.data, '00000000000000000000000000000000', '00'.repeat(64));
  if (!user || !valid) return { success: false, error: 'Invalid handle or password' };

  await clearRateLimit(rateKey);
  await createAuthenticatedSession(user.id);
  revalidatePath('/', 'layout');
  return { success: true };
}

export async function register(
  usernameInput: string,
  passwordInput: string,
  safetyAccepted: boolean,
): Promise<ActionResult> {
  const usernameResult = usernameSchema.safeParse(usernameInput);
  if (!usernameResult.success) return { success: false, error: firstZodError(usernameResult.error) };
  const passwordResult = passwordSchema.safeParse(passwordInput);
  if (!passwordResult.success) return { success: false, error: firstZodError(passwordResult.error) };
  if (!safetyAccepted) {
    return { success: false, error: 'Confirm that you are 18+ and agree to the safety rules' };
  }

  const rateKey = await authRateKey('register');
  if (!(await consumeRateLimit(rateKey, 4, 60 * 60 * 1000))) {
    return { success: false, error: 'Too many signup attempts. Try again later.' };
  }
  if (await getUserAuthByUsername(usernameResult.data)) {
    return { success: false, error: 'That handle is unavailable' };
  }

  const { hash, salt } = await hashPassword(passwordResult.data);
  try {
    const user = await createUser(usernameResult.data, hash, salt);
    await createAuthenticatedSession(user.id);
    revalidatePath('/', 'layout');
    return { success: true };
  } catch {
    return { success: false, error: 'That handle is unavailable' };
  }
}

export async function logout(): Promise<void> {
  await destroyAuthenticatedSession();
  revalidatePath('/', 'layout');
}

export async function createPromise(input: {
  promiseeUsername: string;
  description: string;
  successCriteria: string;
  whyItMatters: string;
  supportNeeded: string;
  changePlan: string;
  dueAt: number;
  safetyAcknowledged: boolean;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Your session expired. Sign in and try again.' };
  const rateKey = fingerprint(`promise:${user.id}`);
  if (!(await consumeRateLimit(rateKey, 12, 60 * 60 * 1000))) {
    return { success: false, error: 'Proposal limit reached. Try again later.' };
  }
  const parsed = createPromiseSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: firstZodError(parsed.error) };
  const dateError = validateDueDate(parsed.data.dueAt);
  if (dateError) return { success: false, error: dateError };
  const result = await createPromiseRecord(user.id, parsed.data);
  if (result.success) revalidatePath('/');
  return result;
}

async function parsePromiseAction(
  promiseId: string,
  action: (id: string, userId: string) => Promise<ActionResult>,
): Promise<ActionResult> {
  const idResult = idSchema.safeParse(promiseId);
  if (!idResult.success) return { success: false, error: 'Invalid promise' };
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Your session expired. Sign in and try again.' };
  const result = await action(idResult.data, user.id);
  if (result.success) revalidatePath('/');
  return result;
}

export async function acceptPromise(promiseId: string): Promise<ActionResult> {
  return parsePromiseAction(promiseId, acceptPromiseRecord);
}

export async function declinePromise(promiseId: string): Promise<ActionResult> {
  return parsePromiseAction(promiseId, declinePromiseRecord);
}

export async function cancelPromise(promiseId: string): Promise<ActionResult> {
  return parsePromiseAction(promiseId, cancelPromiseRecord);
}

export async function submitOutcome(
  promiseId: string,
  outcomeInput: string,
  noteInput: string,
): Promise<ActionResult> {
  const idResult = idSchema.safeParse(promiseId);
  const outcomeResult = selfOutcomeSchema.safeParse(outcomeInput);
  const noteResult = outcomeNoteSchema.safeParse(noteInput);
  if (!idResult.success) return { success: false, error: 'Invalid promise' };
  if (!outcomeResult.success) return { success: false, error: 'Choose what happened' };
  if (!noteResult.success) return { success: false, error: firstZodError(noteResult.error) };
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Your session expired. Sign in and try again.' };
  const result = await submitOutcomeRecord(idResult.data, user.id, outcomeResult.data, noteResult.data);
  if (result.success) revalidatePath('/');
  return result;
}

export async function respondToOutcome(
  promiseId: string,
  perspectiveInput: string,
  noteInput: string,
): Promise<ActionResult> {
  const idResult = idSchema.safeParse(promiseId);
  const perspectiveResult = perspectiveSchema.safeParse(perspectiveInput);
  const noteResult = outcomeNoteSchema.safeParse(noteInput);
  if (!idResult.success) return { success: false, error: 'Invalid promise' };
  if (!perspectiveResult.success) return { success: false, error: 'Choose your perspective' };
  if (!noteResult.success) return { success: false, error: firstZodError(noteResult.error) };
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Your session expired. Sign in and try again.' };
  const result = await respondToOutcomeRecord(
    idResult.data,
    user.id,
    perspectiveResult.data,
    noteResult.data,
  );
  if (result.success) revalidatePath('/');
  return result;
}

export async function saveRepairPlan(promiseId: string, planInput: string): Promise<ActionResult> {
  const idResult = idSchema.safeParse(promiseId);
  const planResult = repairPlanSchema.safeParse(planInput);
  if (!idResult.success) return { success: false, error: 'Invalid promise' };
  if (!planResult.success) return { success: false, error: firstZodError(planResult.error) };
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Your session expired. Sign in and try again.' };
  const result = await saveRepairPlanRecord(idResult.data, user.id, planResult.data);
  if (result.success) revalidatePath('/');
  return result;
}

export async function blockUser(blockedUserId: string): Promise<ActionResult> {
  const idResult = idSchema.safeParse(blockedUserId);
  if (!idResult.success) return { success: false, error: 'Invalid account' };
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Your session expired. Sign in and try again.' };
  const result = await blockUserRecord(user.id, idResult.data);
  if (result.success) revalidatePath('/');
  return result;
}

export async function reportPromise(promiseId: string, reasonInput: string): Promise<ActionResult> {
  const idResult = idSchema.safeParse(promiseId);
  const reasonResult = reportReasonSchema.safeParse(reasonInput);
  if (!idResult.success) return { success: false, error: 'Invalid promise' };
  if (!reasonResult.success) return { success: false, error: firstZodError(reasonResult.error) };
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Your session expired. Sign in and try again.' };
  const rateKey = fingerprint(`report:${user.id}`);
  if (!(await consumeRateLimit(rateKey, 10, 24 * 60 * 60 * 1000))) {
    return { success: false, error: 'Report limit reached. Contact support for urgent help.' };
  }
  return reportPromiseRecord(idResult.data, user.id, reasonResult.data);
}
