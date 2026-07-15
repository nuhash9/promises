import type { Row, Transaction } from '@libsql/client';
import { db } from './db';
import {
  ACTIVE_GRACE_MS,
  CAPACITY_LIMIT,
  INVITE_TTL_MS,
  OUTCOME_RESPONSE_TTL_MS,
  getOutcomeStatus,
} from './domain';
import { createId } from './security';
import type {
  DashboardData,
  PromiseStatus,
  PromiseWithPeople,
  RecipientPerspective,
  SelfOutcome,
  User,
} from '@/types';

type NewPromise = {
  promiseeUsername: string;
  description: string;
  successCriteria: string;
  whyItMatters: string | null;
  supportNeeded: string | null;
  changePlan: string | null;
  dueAt: number;
};

type StoreResult = { success: true } | { success: false; error: string };

function text(value: unknown): string {
  return String(value);
}

function number(value: unknown): number {
  return typeof value === 'bigint' ? Number(value) : Number(value);
}

function nullableText(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function nullableNumber(value: unknown): number | null {
  return value === null || value === undefined ? null : number(value);
}

function mapUser(row: Row, prefix = ''): User {
  return {
    id: text(row[`${prefix}id`]),
    username: text(row[`${prefix}username`]),
    createdAt: number(row[`${prefix}created_at`]),
  };
}

function mapPromise(row: Row): PromiseWithPeople {
  return {
    id: text(row.id),
    promiserId: text(row.promiser_id),
    promiseeId: text(row.promisee_id),
    description: text(row.description),
    successCriteria: text(row.success_criteria),
    whyItMatters: nullableText(row.why_it_matters),
    supportNeeded: nullableText(row.support_needed),
    changePlan: nullableText(row.change_plan),
    status: text(row.status) as PromiseStatus,
    dueAt: number(row.due_at),
    createdAt: number(row.created_at),
    acceptedAt: nullableNumber(row.accepted_at),
    submittedAt: nullableNumber(row.submitted_at),
    resolvedAt: nullableNumber(row.resolved_at),
    selfOutcome: nullableText(row.self_outcome) as SelfOutcome | null,
    selfNote: nullableText(row.self_note),
    recipientPerspective: nullableText(row.recipient_perspective) as RecipientPerspective | null,
    recipientNote: nullableText(row.recipient_note),
    repairPlan: nullableText(row.repair_plan),
    promiser: mapUser(row, 'promiser_'),
    promisee: mapUser(row, 'promisee_'),
  };
}

async function addEvent(
  tx: Transaction,
  promiseId: string,
  actorId: string | null,
  eventType: string,
  note: string | null = null,
): Promise<void> {
  await tx.execute({
    sql: `INSERT INTO promise_events (id, promise_id, actor_id, event_type, note, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`,
    args: [createId(), promiseId, actorId, eventType, note, Date.now()],
  });
}

async function usedCapacity(tx: Transaction, userId: string): Promise<number> {
  const result = await tx.execute({
    sql: `SELECT COUNT(*) AS used
      FROM promises
      WHERE
        (promiser_id = ? AND status IN ('proposed', 'active', 'awaiting_confirmation'))
        OR
        (promisee_id = ? AND status IN ('active', 'awaiting_confirmation'))`,
    args: [userId, userId],
  });
  return number(result.rows[0]?.used || 0);
}

async function withWriteTransaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
  const client = await db();
  const tx = await client.transaction('write');
  try {
    const result = await work(tx);
    await tx.commit();
    return result;
  } catch (error) {
    await tx.rollback();
    throw error;
  }
}

export async function applyTimeTransitions(now = Date.now()): Promise<void> {
  await withWriteTransaction(async tx => {
    const eligible = await tx.execute({
      sql: `SELECT id, status
        FROM promises
        WHERE
          (status = 'proposed' AND (created_at + ? <= ? OR due_at <= ?))
          OR (status = 'active' AND due_at + ? <= ?)
          OR (status = 'awaiting_confirmation' AND submitted_at + ? <= ?)`,
      args: [INVITE_TTL_MS, now, now, ACTIVE_GRACE_MS, now, OUTCOME_RESPONSE_TTL_MS, now],
    });

    for (const row of eligible.rows) {
      const id = text(row.id);
      const status = text(row.status);
      if (status === 'proposed') {
        const changed = await tx.execute({
          sql: `UPDATE promises SET status = 'expired', resolved_at = ?
            WHERE id = ? AND status = 'proposed'`,
          args: [now, id],
        });
        if (changed.rowsAffected) await addEvent(tx, id, null, 'expired');
      } else if (status === 'active') {
        const changed = await tx.execute({
          sql: `UPDATE promises
            SET status = 'needs_repair', resolved_at = ?, recipient_note = ?
            WHERE id = ? AND status = 'active'`,
          args: [now, 'No check-in was recorded before the grace period ended.', id],
        });
        if (changed.rowsAffected) await addEvent(tx, id, null, 'grace_period_ended');
      } else {
        const changed = await tx.execute({
          sql: `UPDATE promises SET status = 'no_shared_resolution', resolved_at = ?
            WHERE id = ? AND status = 'awaiting_confirmation'`,
          args: [now, id],
        });
        if (changed.rowsAffected) await addEvent(tx, id, null, 'response_window_ended');
      }
    }
  });
}

export async function getUserById(id: string): Promise<User | null> {
  const client = await db();
  const result = await client.execute({
    sql: 'SELECT id, username, created_at FROM users WHERE id = ? LIMIT 1',
    args: [id],
  });
  return result.rows[0] ? mapUser(result.rows[0]) : null;
}

export async function getUserAuthByUsername(username: string): Promise<{
  id: string;
  username: string;
  passwordHash: string;
  passwordSalt: string;
} | null> {
  const client = await db();
  const result = await client.execute({
    sql: `SELECT id, username, password_hash, password_salt
      FROM users WHERE username = ? COLLATE NOCASE LIMIT 1`,
    args: [username],
  });
  const row = result.rows[0];
  if (!row) return null;
  return {
    id: text(row.id),
    username: text(row.username),
    passwordHash: text(row.password_hash),
    passwordSalt: text(row.password_salt),
  };
}

export async function createUser(
  username: string,
  passwordHash: string,
  passwordSalt: string,
): Promise<User> {
  const client = await db();
  const id = createId();
  const createdAt = Date.now();
  await client.execute({
    sql: `INSERT INTO users
      (id, username, password_hash, password_salt, created_at, accepted_safety_at)
      VALUES (?, ?, ?, ?, ?, ?)`,
    args: [id, username, passwordHash, passwordSalt, createdAt, createdAt],
  });
  return { id, username, createdAt };
}

export async function createSession(
  tokenHash: string,
  userId: string,
  expiresAt: number,
): Promise<void> {
  const client = await db();
  const now = Date.now();
  await client.batch(
    [
      { sql: 'DELETE FROM sessions WHERE expires_at <= ?', args: [now] },
      {
        sql: `INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
          VALUES (?, ?, ?, ?)`,
        args: [tokenHash, userId, expiresAt, now],
      },
    ],
    'write',
  );
}

export async function deleteSession(tokenHash: string): Promise<void> {
  const client = await db();
  await client.execute({ sql: 'DELETE FROM sessions WHERE token_hash = ?', args: [tokenHash] });
}

export async function getUserBySession(tokenHash: string): Promise<User | null> {
  const client = await db();
  const result = await client.execute({
    sql: `SELECT u.id, u.username, u.created_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?
      LIMIT 1`,
    args: [tokenHash, Date.now()],
  });
  return result.rows[0] ? mapUser(result.rows[0]) : null;
}

export async function consumeRateLimit(
  rateKey: string,
  maxAttempts = 8,
  windowMs = 15 * 60 * 1000,
): Promise<boolean> {
  return withWriteTransaction(async tx => {
    const now = Date.now();
    const result = await tx.execute({
      sql: 'SELECT attempts, window_started_at FROM auth_rate_limits WHERE rate_key = ?',
      args: [rateKey],
    });
    const row = result.rows[0];
    if (!row || number(row.window_started_at) + windowMs <= now) {
      await tx.execute({
        sql: `INSERT INTO auth_rate_limits (rate_key, attempts, window_started_at)
          VALUES (?, 1, ?)
          ON CONFLICT(rate_key) DO UPDATE SET attempts = 1, window_started_at = excluded.window_started_at`,
        args: [rateKey, now],
      });
      return true;
    }
    const attempts = number(row.attempts);
    if (attempts >= maxAttempts) return false;
    await tx.execute({
      sql: 'UPDATE auth_rate_limits SET attempts = attempts + 1 WHERE rate_key = ?',
      args: [rateKey],
    });
    return true;
  });
}

export async function clearRateLimit(rateKey: string): Promise<void> {
  const client = await db();
  await client.execute({ sql: 'DELETE FROM auth_rate_limits WHERE rate_key = ?', args: [rateKey] });
}

export async function getDashboard(userId: string): Promise<DashboardData | null> {
  await applyTimeTransitions();
  const client = await db();
  const user = await getUserById(userId);
  if (!user) return null;
  const [promisesResult, capacityResult] = await Promise.all([
    client.execute({
      sql: `SELECT p.*,
          promiser.id AS promiser_id, promiser.username AS promiser_username,
          promiser.created_at AS promiser_created_at,
          promisee.id AS promisee_id, promisee.username AS promisee_username,
          promisee.created_at AS promisee_created_at
        FROM promises p
        JOIN users promiser ON promiser.id = p.promiser_id
        JOIN users promisee ON promisee.id = p.promisee_id
        WHERE p.promiser_id = ? OR p.promisee_id = ?
        ORDER BY p.created_at DESC`,
      args: [userId, userId],
    }),
    client.execute({
      sql: `SELECT COUNT(*) AS used FROM promises
        WHERE
          (promiser_id = ? AND status IN ('proposed', 'active', 'awaiting_confirmation'))
          OR
          (promisee_id = ? AND status IN ('active', 'awaiting_confirmation'))`,
      args: [userId, userId],
    }),
  ]);
  return {
    user,
    promises: promisesResult.rows.map(mapPromise),
    usedCapacity: number(capacityResult.rows[0]?.used || 0),
    capacityLimit: CAPACITY_LIMIT,
  };
}

export async function createPromiseRecord(userId: string, input: NewPromise): Promise<StoreResult> {
  await applyTimeTransitions();
  return withWriteTransaction(async tx => {
    const recipientResult = await tx.execute({
      sql: 'SELECT id FROM users WHERE username = ? COLLATE NOCASE LIMIT 1',
      args: [input.promiseeUsername],
    });
    const recipientId = recipientResult.rows[0] ? text(recipientResult.rows[0].id) : null;
    if (!recipientId) return { success: false, error: 'No account has that exact handle yet' };
    if (recipientId === userId) return { success: false, error: 'Choose someone other than yourself' };

    const blocked = await tx.execute({
      sql: `SELECT 1 FROM blocks
        WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)
        LIMIT 1`,
      args: [userId, recipientId, recipientId, userId],
    });
    if (blocked.rows.length) return { success: false, error: 'You cannot send a promise to this account' };

    if ((await usedCapacity(tx, userId)) >= CAPACITY_LIMIT) {
      return { success: false, error: 'All three promise slots are in use' };
    }

    const existingInvite = await tx.execute({
      sql: `SELECT 1 FROM promises
        WHERE promiser_id = ? AND promisee_id = ? AND status = 'proposed' LIMIT 1`,
      args: [userId, recipientId],
    });
    if (existingInvite.rows.length) {
      return { success: false, error: 'You already have a proposal waiting for this person' };
    }

    const id = createId();
    const now = Date.now();
    await tx.execute({
      sql: `INSERT INTO promises (
          id, promiser_id, promisee_id, description, success_criteria,
          why_it_matters, support_needed, change_plan, status, due_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'proposed', ?, ?)`,
      args: [
        id,
        userId,
        recipientId,
        input.description,
        input.successCriteria,
        input.whyItMatters,
        input.supportNeeded,
        input.changePlan,
        input.dueAt,
        now,
      ],
    });
    await addEvent(tx, id, userId, 'proposed');
    return { success: true };
  });
}

export async function acceptPromiseRecord(promiseId: string, userId: string): Promise<StoreResult> {
  await applyTimeTransitions();
  return withWriteTransaction(async tx => {
    const promise = await tx.execute({
      sql: `SELECT promisee_id FROM promises
        WHERE id = ? AND promisee_id = ? AND status = 'proposed' LIMIT 1`,
      args: [promiseId, userId],
    });
    if (!promise.rows.length) return { success: false, error: 'This proposal is no longer available' };
    if ((await usedCapacity(tx, userId)) >= CAPACITY_LIMIT) {
      return { success: false, error: 'You need an open promise slot before agreeing' };
    }
    const now = Date.now();
    const changed = await tx.execute({
      sql: `UPDATE promises SET status = 'active', accepted_at = ?
        WHERE id = ? AND promisee_id = ? AND status = 'proposed'`,
      args: [now, promiseId, userId],
    });
    if (!changed.rowsAffected) return { success: false, error: 'This proposal has already changed' };
    await addEvent(tx, promiseId, userId, 'accepted');
    return { success: true };
  });
}

async function closeProposal(
  promiseId: string,
  userId: string,
  role: 'promisee' | 'promiser',
  status: 'declined' | 'cancelled',
): Promise<StoreResult> {
  return withWriteTransaction(async tx => {
    const column = role === 'promisee' ? 'promisee_id' : 'promiser_id';
    const changed = await tx.execute({
      sql: `UPDATE promises SET status = ?, resolved_at = ?
        WHERE id = ? AND ${column} = ? AND status = 'proposed'`,
      args: [status, Date.now(), promiseId, userId],
    });
    if (!changed.rowsAffected) return { success: false, error: 'This proposal has already changed' };
    await addEvent(tx, promiseId, userId, status);
    return { success: true };
  });
}

export async function declinePromiseRecord(promiseId: string, userId: string): Promise<StoreResult> {
  return closeProposal(promiseId, userId, 'promisee', 'declined');
}

export async function cancelPromiseRecord(promiseId: string, userId: string): Promise<StoreResult> {
  return closeProposal(promiseId, userId, 'promiser', 'cancelled');
}

export async function submitOutcomeRecord(
  promiseId: string,
  userId: string,
  outcome: SelfOutcome,
  note: string,
): Promise<StoreResult> {
  await applyTimeTransitions();
  return withWriteTransaction(async tx => {
    const changed = await tx.execute({
      sql: `UPDATE promises
        SET status = 'awaiting_confirmation', submitted_at = ?, self_outcome = ?, self_note = ?
        WHERE id = ? AND promiser_id = ? AND status = 'active'`,
      args: [Date.now(), outcome, note, promiseId, userId],
    });
    if (!changed.rowsAffected) return { success: false, error: 'This promise is not ready for a check-in' };
    await addEvent(tx, promiseId, userId, 'outcome_submitted', outcome);
    return { success: true };
  });
}

export async function respondToOutcomeRecord(
  promiseId: string,
  userId: string,
  perspective: RecipientPerspective,
  note: string,
): Promise<StoreResult> {
  await applyTimeTransitions();
  return withWriteTransaction(async tx => {
    const result = await tx.execute({
      sql: `SELECT self_outcome FROM promises
        WHERE id = ? AND promisee_id = ? AND status = 'awaiting_confirmation' LIMIT 1`,
      args: [promiseId, userId],
    });
    if (!result.rows[0]?.self_outcome) {
      return { success: false, error: 'This check-in is no longer awaiting a response' };
    }
    const status = getOutcomeStatus(text(result.rows[0].self_outcome) as SelfOutcome, perspective);
    const changed = await tx.execute({
      sql: `UPDATE promises
        SET status = ?, recipient_perspective = ?, recipient_note = ?, resolved_at = ?
        WHERE id = ? AND promisee_id = ? AND status = 'awaiting_confirmation'`,
      args: [status, perspective, note, Date.now(), promiseId, userId],
    });
    if (!changed.rowsAffected) return { success: false, error: 'This check-in has already changed' };
    await addEvent(tx, promiseId, userId, status === 'kept' ? 'confirmed_kept' : 'repair_requested', note);
    return { success: true };
  });
}

export async function saveRepairPlanRecord(
  promiseId: string,
  userId: string,
  plan: string,
): Promise<StoreResult> {
  return withWriteTransaction(async tx => {
    const changed = await tx.execute({
      sql: `UPDATE promises SET status = 'repaired', repair_plan = ?, resolved_at = ?
        WHERE id = ? AND promiser_id = ? AND status = 'needs_repair'`,
      args: [plan, Date.now(), promiseId, userId],
    });
    if (!changed.rowsAffected) return { success: false, error: 'This repair step is no longer available' };
    await addEvent(tx, promiseId, userId, 'repair_plan_shared', plan);
    return { success: true };
  });
}

export async function blockUserRecord(userId: string, blockedId: string): Promise<StoreResult> {
  if (userId === blockedId) return { success: false, error: 'You cannot block yourself' };
  const client = await db();
  await client.execute({
    sql: `INSERT INTO blocks (blocker_id, blocked_id, created_at)
      VALUES (?, ?, ?) ON CONFLICT(blocker_id, blocked_id) DO NOTHING`,
    args: [userId, blockedId, Date.now()],
  });
  return { success: true };
}

export async function reportPromiseRecord(
  promiseId: string,
  userId: string,
  reason: string,
): Promise<StoreResult> {
  const client = await db();
  const result = await client.execute({
    sql: `SELECT promiser_id, promisee_id FROM promises
      WHERE id = ? AND (promiser_id = ? OR promisee_id = ?) LIMIT 1`,
    args: [promiseId, userId, userId],
  });
  const row = result.rows[0];
  if (!row) return { success: false, error: 'Promise not found' };
  const reportedUserId = text(row.promiser_id) === userId ? text(row.promisee_id) : text(row.promiser_id);
  await client.execute({
    sql: `INSERT INTO reports
      (id, reporter_id, reported_user_id, promise_id, reason, created_at, status)
      VALUES (?, ?, ?, ?, ?, ?, 'open')`,
    args: [createId(), userId, reportedUserId, promiseId, reason, Date.now()],
  });
  return { success: true };
}
