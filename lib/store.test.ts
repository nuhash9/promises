import { beforeAll, describe, expect, it } from 'vitest';
import {
  acceptPromiseRecord,
  createPromiseRecord,
  createUser,
  declinePromiseRecord,
  getDashboard,
  respondToOutcomeRecord,
  submitOutcomeRecord,
} from './store';

const dueAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
const input = (username: string, label: string) => ({
  promiseeUsername: username,
  description: `Deliver the ${label} draft`,
  successCriteria: 'The recipient can open the final document without errors.',
  whyItMatters: null,
  supportNeeded: null,
  changePlan: null,
  dueAt,
});

let aliceId: string;
let bobId: string;
let carolId: string;
beforeAll(async () => {
  process.env.TURSO_DATABASE_URL = `file:/tmp/promises-test-${process.pid}.db`;
  const alice = await createUser('alice_test', 'hash', 'salt');
  const bob = await createUser('bob_test', 'hash', 'salt');
  const carol = await createUser('carol_test', 'hash', 'salt');
  await createUser('dev_test', 'hash', 'salt');
  aliceId = alice.id;
  bobId = bob.id;
  carolId = carol.id;
});

describe('transactional promise protocol', () => {
  it('caps capacity at three and releases a slot when a proposal is declined', async () => {
    expect((await createPromiseRecord(aliceId, input('bob_test', 'first'))).success).toBe(true);
    expect((await createPromiseRecord(aliceId, input('carol_test', 'second'))).success).toBe(true);
    expect((await createPromiseRecord(aliceId, input('dev_test', 'third'))).success).toBe(true);

    const duplicate = await createPromiseRecord(aliceId, input('bob_test', 'fourth'));
    expect(duplicate.success).toBe(false);
    if (!duplicate.success) expect(duplicate.error).toContain('three');

    const dashboard = await getDashboard(aliceId);
    expect(dashboard?.usedCapacity).toBe(3);
    const proposal = dashboard?.promises.find(promise => promise.promiseeId === bobId);
    expect(proposal).toBeDefined();
    expect((await declinePromiseRecord(proposal!.id, bobId)).success).toBe(true);
    expect((await createPromiseRecord(aliceId, input('bob_test', 'replacement'))).success).toBe(true);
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
});
