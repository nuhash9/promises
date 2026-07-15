import { existsSync, unlinkSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  acceptPromiseRecord,
  applyTimeTransitions,
  blockUserRecord,
  createPromiseRecord,
  createRelationshipInvite,
  createSession,
  createUser,
  deleteAccountRecord,
  deleteSession,
  declinePromiseRecord,
  endPromiseRecord,
  getDashboard,
  getUserBySession,
  consumeRateLimit,
  clearRateLimit,
  reportPromiseRecord,
  requestPromiseChangesRecord,
  respondToOutcomeRecord,
  submitOutcomeRecord,
} from './store';
import { db } from './db';

const dueAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
const databasePath = `/tmp/promises-test-${process.pid}.db`;
const input = async (recipientId: string, username: string, label: string) => ({
  promiseeUsername: username,
  inviteCode: (await createRelationshipInvite(recipientId)).inviteCode,
  description: `Deliver the ${label} draft`,
  successCriteria: 'The recipient can open the final document without errors.',
  whyItMatters: null,
  supportNeeded: null,
  changePlan: null,
  dueAt,
  creatorTimeZone: 'UTC',
});

let aliceId: string;
let bobId: string;
let carolId: string;
let devId: string;
let erinId: string;
let fionaId: string;
let georgeId: string;
beforeAll(async () => {
  if (existsSync(databasePath)) unlinkSync(databasePath);
  process.env.TURSO_DATABASE_URL = `file:${databasePath}`;
  const alice = await createUser('alice_test', 'hash', 'salt');
  const bob = await createUser('bob_test', 'hash', 'salt');
  const carol = await createUser('carol_test', 'hash', 'salt');
  const dev = await createUser('dev_test', 'hash', 'salt');
  const erin = await createUser('erin_test', 'hash', 'salt');
  const fiona = await createUser('fiona_test', 'hash', 'salt');
  const george = await createUser('george_test', 'hash', 'salt');
  aliceId = alice.id;
  bobId = bob.id;
  carolId = carol.id;
  devId = dev.id;
  erinId = erin.id;
  fionaId = fiona.id;
  georgeId = george.id;
});

afterAll(async () => {
  await global.__promisesDb?.close();
  global.__promisesDb = undefined;
  global.__promisesDbReady = undefined;
  if (existsSync(databasePath)) unlinkSync(databasePath);
});

describe.sequential('transactional promise protocol', () => {
  it('caps capacity at three and releases a slot when a proposal is declined', async () => {
    const firstInput = await input(bobId, 'bob_test', 'first');
    expect((await createPromiseRecord(aliceId, firstInput)).success).toBe(true);
    const reusedInvite = await createPromiseRecord(aliceId, { ...firstInput, description: 'Reuse code attempt' });
    expect(reusedInvite.success).toBe(false);
    if (!reusedInvite.success) expect(reusedInvite.error).toContain('do not match');
    expect((await createPromiseRecord(aliceId, await input(carolId, 'carol_test', 'second'))).success).toBe(true);
    expect((await createPromiseRecord(aliceId, await input(devId, 'dev_test', 'third'))).success).toBe(true);

    const duplicate = await createPromiseRecord(aliceId, await input(bobId, 'bob_test', 'fourth'));
    expect(duplicate.success).toBe(false);
    if (!duplicate.success) expect(duplicate.error).toContain('three');

    const dashboard = await getDashboard(aliceId);
    expect(dashboard?.usedCapacity).toBe(3);
    const proposal = dashboard?.promises.find(promise => promise.promiseeId === bobId);
    expect(proposal).toBeDefined();
    expect((await declinePromiseRecord(proposal!.id, bobId)).success).toBe(true);
    expect((await createPromiseRecord(aliceId, await input(bobId, 'bob_test', 'replacement'))).success).toBe(true);
  });

  it('stores both perspectives and never lets the recipient judge before self-report', async () => {
    const dashboard = await getDashboard(aliceId);
    const proposal = dashboard!.promises.find(
      promise => promise.promiseeId === bobId && promise.status === 'proposed',
    );
    expect(proposal).toBeDefined();
    expect((await acceptPromiseRecord(proposal!.id, carolId)).success).toBe(false);
    expect((await acceptPromiseRecord(proposal!.id, bobId)).success).toBe(true);
    expect((await submitOutcomeRecord(proposal!.id, bobId, 'completed', 'Wrong actor')).success).toBe(false);
    expect((await submitOutcomeRecord(proposal!.id, aliceId, 'completed', 'The file was sent.')).success).toBe(true);
    expect((await respondToOutcomeRecord(proposal!.id, bobId, 'different_view', 'One image is still missing.')).success).toBe(true);

    const after = await getDashboard(aliceId);
    const repaired = after!.promises.find(promise => promise.id === proposal!.id);
    expect(repaired?.status).toBe('needs_repair');
    expect(repaired?.selfOutcome).toBe('completed');
    expect(repaired?.recipientPerspective).toBe('different_view');
  });

  it('lets either participant exit immediately and makes blocking close shared open loops', async () => {
    const dashboard = await getDashboard(aliceId);
    const carolProposal = dashboard!.promises.find(
      promise => promise.promiseeId === carolId && promise.status === 'proposed',
    );
    expect((await acceptPromiseRecord(carolProposal!.id, carolId)).success).toBe(true);
    expect((await endPromiseRecord(carolProposal!.id, carolId)).success).toBe(true);

    const bobProposal = await createPromiseRecord(aliceId, await input(bobId, 'bob_test', 'block test'));
    expect(bobProposal.success).toBe(true);
    const beforeBlock = await getDashboard(aliceId);
    const openWithBob = beforeBlock!.promises.find(
      promise => promise.promiseeId === bobId && promise.status === 'proposed',
    );
    expect(openWithBob).toBeDefined();
    expect((await blockUserRecord(bobId, aliceId)).success).toBe(true);
    const afterBlock = await getDashboard(aliceId);
    expect(afterBlock!.promises.find(promise => promise.id === openWithBob!.id)?.status).toBe('no_shared_resolution');
  });

  it('supports pre-acceptance revision without holding capacity and closes overdue work neutrally', async () => {
    expect((await createPromiseRecord(aliceId, await input(erinId, 'erin_test', 'revision'))).success).toBe(true);
    const proposed = (await getDashboard(aliceId))!.promises.find(
      promise => promise.promiseeId === erinId && promise.status === 'proposed',
    );
    expect((await requestPromiseChangesRecord(proposed!.id, erinId, 'Please make the delivery format explicit.')).success).toBe(true);
    expect((await getDashboard(aliceId))!.promises.find(promise => promise.id === proposed!.id)?.status).toBe('declined');

    expect((await createPromiseRecord(aliceId, await input(erinId, 'erin_test', 'revised'))).success).toBe(true);
    const revised = (await getDashboard(aliceId))!.promises.find(
      promise => promise.promiseeId === erinId && promise.status === 'proposed',
    );
    expect((await acceptPromiseRecord(revised!.id, erinId)).success).toBe(true);
    await applyTimeTransitions(dueAt + 3 * 24 * 60 * 60 * 1000 + 1);
    const closed = (await getDashboard(aliceId))!.promises.find(promise => promise.id === revised!.id);
    expect(closed?.status).toBe('no_shared_resolution');
    expect(closed?.recipientNote).toBeNull();
  });

  it('deduplicates safety reports for the same reporter and promise', async () => {
    const promise = (await getDashboard(aliceId))!.promises[0];
    const first = await reportPromiseRecord(promise.id, aliceId, 'Unsafe pressure in this agreement.');
    const duplicate = await reportPromiseRecord(promise.id, aliceId, 'A duplicate report.');
    expect(first.success && first.alreadyReported).toBe(false);
    expect(duplicate.success && duplicate.alreadyReported).toBe(true);
  });

  it('preserves a pseudonymous open safety case when either account is deleted', async () => {
    expect((await createPromiseRecord(fionaId, await input(georgeId, 'george_test', 'safety case'))).success).toBe(true);
    const promise = (await getDashboard(fionaId))!.promises.find(item => item.promiseeId === georgeId)!;
    const report = await reportPromiseRecord(promise.id, fionaId, 'Repeated coercive pressure.');
    expect(report.success).toBe(true);
    if (!report.success || !report.reportId) throw new Error('Expected a stored report');

    expect((await deleteAccountRecord(georgeId)).success).toBe(true);
    let stored = await (await db()).execute({
      sql: `SELECT reporter_id, reported_user_id, reporter_ref, reported_user_ref, promise_id, reason
        FROM reports WHERE id = ?`,
      args: [report.reportId],
    });
    expect(stored.rows).toHaveLength(1);
    expect(stored.rows[0].reporter_id).toBe(fionaId);
    expect(stored.rows[0].reported_user_id).toBeNull();
    expect(stored.rows[0].promise_id).toBeNull();
    expect(String(stored.rows[0].reported_user_ref)).toHaveLength(64);

    expect((await deleteAccountRecord(fionaId)).success).toBe(true);
    stored = await (await db()).execute({
      sql: 'SELECT reporter_id, reported_user_id, reporter_ref, reported_user_ref, reason FROM reports WHERE id = ?',
      args: [report.reportId],
    });
    expect(stored.rows).toHaveLength(1);
    expect(stored.rows[0].reporter_id).toBeNull();
    expect(stored.rows[0].reported_user_id).toBeNull();
    expect(String(stored.rows[0].reporter_ref)).toHaveLength(64);
    expect(stored.rows[0].reason).toBe('Repeated coercive pressure.');
  });

  it('expires sessions and enforces bounded database rate limits', async () => {
    await createSession('session-token-hash', aliceId, Date.now() + 60_000);
    expect((await getUserBySession('session-token-hash'))?.id).toBe(aliceId);
    await deleteSession('session-token-hash');
    expect(await getUserBySession('session-token-hash')).toBeNull();

    expect(await consumeRateLimit('test-limit', 2, 60_000)).toBe(true);
    expect(await consumeRateLimit('test-limit', 2, 60_000)).toBe(true);
    expect(await consumeRateLimit('test-limit', 2, 60_000)).toBe(false);
    await clearRateLimit('test-limit');
    expect(await consumeRateLimit('test-limit', 2, 60_000)).toBe(true);
  });
});
