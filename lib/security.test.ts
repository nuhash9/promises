import { describe, expect, it } from 'vitest';
import {
  createInviteCode,
  hashInviteCode,
  hashPassword,
  secretsMatch,
  verifyPassword,
} from './security';

describe('security primitives', () => {
  it('uses high-entropy one-time codes and canonical hashing', () => {
    const first = createInviteCode();
    const second = createInviteCode();
    expect(first).toMatch(/^P-(?:[A-F0-9]{8}-){3}[A-F0-9]{8}$/);
    expect(first).not.toBe(second);
    expect(hashInviteCode(first.toLowerCase())).toBe(hashInviteCode(first));
  });

  it('compares configured secrets without comparing raw strings', () => {
    expect(secretsMatch('correct horse battery staple', 'correct horse battery staple')).toBe(true);
    expect(secretsMatch('correct horse battery staple', 'wrong value')).toBe(false);
  });

  it('stores password verifiers rather than passwords', async () => {
    const { hash, salt } = await hashPassword('a very long passphrase');
    expect(hash).not.toContain('a very long passphrase');
    expect(await verifyPassword('a very long passphrase', salt, hash)).toBe(true);
    expect(await verifyPassword('incorrect passphrase', salt, hash)).toBe(false);
  });
});
