import { describe, expect, it, vi } from 'vitest';
import { finalizeLoginAttempt } from './login-policy';

describe('login failure policy', () => {
  it('never lets an attacker-controlled failure bucket block correct credentials', async () => {
    const rejectedFailureBucket = vi.fn(async () => false);
    const clearFailures = vi.fn(async () => undefined);
    expect(await finalizeLoginAttempt(true, rejectedFailureBucket, clearFailures)).toBe(true);
    expect(rejectedFailureBucket).not.toHaveBeenCalled();
    expect(clearFailures).toHaveBeenCalledOnce();
  });

  it('records only invalid credentials in the account failure bucket', async () => {
    const recordFailure = vi.fn(async () => true);
    const clearFailures = vi.fn(async () => undefined);
    expect(await finalizeLoginAttempt(false, recordFailure, clearFailures)).toBe(false);
    expect(recordFailure).toHaveBeenCalledOnce();
    expect(clearFailures).not.toHaveBeenCalled();
  });
});
