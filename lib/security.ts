import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

export async function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
  const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  return { salt, hash: derived.toString('hex') };
}

export async function verifyPassword(password: string, salt: string, expectedHash: string) {
  const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  const expected = Buffer.from(expectedHash, 'hex');
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

export function createSessionToken() {
  return randomBytes(32).toString('base64url');
}

export function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function createId() {
  return randomBytes(16).toString('hex');
}

export function fingerprint(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export function secretsMatch(candidate: string, expected: string) {
  const candidateHash = Buffer.from(fingerprint(candidate));
  const expectedHash = Buffer.from(fingerprint(expected));
  return timingSafeEqual(candidateHash, expectedHash);
}

export function createInviteCode() {
  const body = randomBytes(16).toString('hex').toUpperCase();
  return `P-${body.match(/.{1,8}/g)!.join('-')}`;
}

export function normalizeInviteCode(value: string) {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function hashInviteCode(value: string) {
  return fingerprint(normalizeInviteCode(value));
}
