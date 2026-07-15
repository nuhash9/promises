'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createAuthenticatedSession, destroyAuthenticatedSession, getCurrentUser } from './auth';
import { fingerprint, hashPassword, secretsMatch, verifyPassword } from './security';
import { notifyReportCreated } from './moderation';
import { finalizeLoginAttempt } from './login-policy';
import {
  acceptPromiseRecord,
  blockUserRecord,
  cancelPromiseRecord,
  clearRateLimit,
  consumeRateLimit,
  createPromiseRecord,
  createRelationshipInvite,
  createUser,
  deleteAccountRecord,
  declinePromiseRecord,
  endPromiseRecord,
  getUserAuthByUsername,
  reportPromiseRecord,
  requestPromiseChangesRecord,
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
import type { ActionResult, InviteCodeResult } from '@/types';

const idSchema = z.string().regex(/^[a-f0-9]{32}$/, 'Invalid promise');

async function requestClientKey(): Promise<string> {
  const requestHeaders = await headers();
  const configuredHeader = process.env.TRUSTED_CLIENT_IP_HEADER?.trim().toLowerCase();
  const trustedHeader = configuredHeader || (process.env.VERCEL ? 'x-vercel-forwarded-for' : null);
  const trustedAddress = trustedHeader
    ? requestHeaders.get(trustedHeader)?.split(',')[0]?.trim()
    : null;
  return fingerprint(`client:${trustedAddress || 'unavailable'}`);
}

async function enforceLimits(
  limits: Array<{ key: string; max: number; windowMs: number }>,
): Promise<boolean> {
  for (const limit of limits) {
    if (!(await consumeRateLimit(limit.key, limit.max, limit.windowMs))) return false;
  }
  return true;
}

function logServerFailure(area: string, error: unknown): void {
  console.error(JSON.stringify({
    level: 'error',
    area,
    error: error instanceof Error ? error.name : 'UnknownError',
    occurredAt: new Date().toISOString(),
  }));
}

export async function login(usernameInput: string, passwordInput: string): Promise<ActionResult> {
  const usernameResult = usernameSchema.safeParse(usernameInput);
  const passwordResult = passwordSchema.safeParse(passwordInput);
  if (!usernameResult.success || !passwordResult.success) {
    return { success: false, error: 'Invalid handle or password' };
  }

  const accountKey = fingerprint(`login-account-failures:${usernameResult.data.toLowerCase()}`);
  const clientKey = await requestClientKey();
  const limited = await enforceLimits([
    { key: fingerprint(`login-${clientKey}`), max: 30, windowMs: 15 * 60 * 1000 },
    { key: fingerprint('login-global-v1'), max: 500, windowMs: 15 * 60 * 1000 },
  ]);
  if (!limited) {
    return { success: false, error: 'Too many attempts. Try again in 15 minutes.' };
  }

  const user = await getUserAuthByUsername(usernameResult.data);
  const valid = user
    ? await verifyPassword(passwordResult.data, user.passwordSalt, user.passwordHash)
    : await verifyPassword(passwordResult.data, '00000000000000000000000000000000', '00'.repeat(64));
  const accepted = await finalizeLoginAttempt(
    Boolean(user && valid),
    () => consumeRateLimit(accountKey, 8, 15 * 60 * 1000),
    () => clearRateLimit(accountKey),
  );
  if (!accepted || !user) return { success: false, error: 'Invalid handle or password' };

  await createAuthenticatedSession(user.id);
  revalidatePath('/', 'layout');
  return { success: true };
}

export async function register(
  usernameInput: string,
  passwordInput: string,
  safetyAccepted: boolean,
  betaAccessInput = '',
): Promise<ActionResult> {
  const usernameResult = usernameSchema.safeParse(usernameInput);
  if (!usernameResult.success) return { success: false, error: firstZodError(usernameResult.error) };
  const passwordResult = passwordSchema.safeParse(passwordInput);
  if (!passwordResult.success) return { success: false, error: firstZodError(passwordResult.error) };
  if (!safetyAccepted) {
    return { success: false, error: 'Confirm that you are 18+ and agree to the safety rules' };
  }
  const clientKey = await requestClientKey();
  const allowed = await enforceLimits([
    { key: fingerprint(`register-${clientKey}`), max: 4, windowMs: 60 * 60 * 1000 },
    { key: fingerprint('register-global-v1'), max: 100, windowMs: 60 * 60 * 1000 },
  ]);
  if (!allowed) {
    return { success: false, error: 'Too many signup attempts. Try again later.' };
  }
  const configuredBetaAccess = process.env.BETA_INVITE_CODE?.trim();
  if (betaAccessInput.length > 128) {
    return { success: false, error: 'That beta access code is not valid' };
  }
  if ((process.env.NODE_ENV === 'production' || configuredBetaAccess)
    && !secretsMatch(betaAccessInput.trim(), configuredBetaAccess || 'not-configured')) {
    return { success: false, error: 'That beta access code is not valid' };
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
  } catch (error) {
    if (error instanceof Error && /unique|constraint/i.test(error.message)) {
      return { success: false, error: 'That handle is unavailable' };
    }
    logServerFailure('register', error);
    return { success: false, error: 'Signup is temporarily unavailable. Please try again.' };
  }
}

export async function logout(): Promise<void> {
  await destroyAuthenticatedSession();
  revalidatePath('/', 'layout');
}

export async function createPromise(input: {
  promiseeUsername: string;
  inviteCode: string;
  description: string;
  successCriteria: string;
  whyItMatters: string;
  supportNeeded: string;
  changePlan: string;
  dueAt: number;
  creatorTimeZone: string;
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

export async function generateInviteCode(): Promise<InviteCodeResult> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Your session expired. Sign in and try again.' };
  const rateKey = fingerprint(`invite:${user.id}`);
  if (!(await consumeRateLimit(rateKey, 12, 24 * 60 * 60 * 1000))) {
    return { success: false, error: 'Invite limit reached. Try again tomorrow.' };
  }
  try {
    const invite = await createRelationshipInvite(user.id);
    return { success: true, ...invite };
  } catch (error) {
    logServerFailure('generate-invite', error);
    return { success: false, error: 'Could not make an invite code. Please try again.' };
  }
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

export async function requestPromiseChanges(
  promiseId: string,
  noteInput: string,
): Promise<ActionResult> {
  const idResult = idSchema.safeParse(promiseId);
  const noteResult = outcomeNoteSchema.safeParse(noteInput);
  if (!idResult.success) return { success: false, error: 'Invalid promise' };
  if (!noteResult.success) return { success: false, error: firstZodError(noteResult.error) };
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Your session expired. Sign in and try again.' };
  const result = await requestPromiseChangesRecord(idResult.data, user.id, noteResult.data);
  if (result.success) revalidatePath('/');
  return result;
}

export async function endPromise(promiseId: string): Promise<ActionResult> {
  return parsePromiseAction(promiseId, endPromiseRecord);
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
  const stored = await reportPromiseRecord(idResult.data, user.id, reasonResult.data);
  if (!stored.success) return stored;
  if (stored.alreadyReported) {
    return { success: true, error: 'You already reported this promise. The existing report remains open.' };
  }
  const notification = stored.reportId
    ? await notifyReportCreated({ reportId: stored.reportId, reason: reasonResult.data })
    : { delivered: false as const, error: 'not_configured' as const };
  if (!notification.delivered) {
    return {
      success: true,
      error: 'Report stored, but the moderator alert is delayed. For urgent support, use the Safety page contact.',
    };
  }
  return { success: true };
}


export async function deleteMyAccount(passwordInput: string): Promise<ActionResult> {
  const passwordResult = passwordSchema.safeParse(passwordInput);
  if (!passwordResult.success) return { success: false, error: 'Enter your current password' };
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Your session expired. Sign in and try again.' };
  const auth = await getUserAuthByUsername(user.username);
  if (!auth || !(await verifyPassword(passwordResult.data, auth.passwordSalt, auth.passwordHash))) {
    return { success: false, error: 'That password is not correct' };
  }
  await destroyAuthenticatedSession();
  const result = await deleteAccountRecord(user.id);
  revalidatePath('/', 'layout');
  return result;
}
