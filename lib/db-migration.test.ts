import { existsSync, unlinkSync } from 'node:fs';
import { createClient } from '@libsql/client/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from './db';

const databasePath = `/tmp/promises-migration-test-${process.pid}.db`;

beforeAll(async () => {
  if (existsSync(databasePath)) unlinkSync(databasePath);
  process.env.TURSO_DATABASE_URL = `file:${databasePath}`;
  global.__promisesDb = undefined;
  global.__promisesDbReady = undefined;

  const legacy = createClient({ url: `file:${databasePath}` });
  await legacy.batch([
    `CREATE TABLE users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      accepted_safety_at INTEGER NOT NULL
    )`,
    `CREATE TABLE reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reported_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      promise_id TEXT,
      reason TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'open'
    )`,
    `INSERT INTO users VALUES
      ('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'legacy_reporter', 'hash', 'salt', 1, 1),
      ('bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', 'legacy_subject', 'hash', 'salt', 1, 1)`,
    `INSERT INTO reports
      (id, reporter_id, reported_user_id, promise_id, reason, created_at, status)
      VALUES (
        'cccccccccccccccccccccccccccccccc',
        'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
        NULL,
        'Legacy open case',
        1,
        'open'
      )`,
  ], 'write');
  legacy.close();
});

afterAll(async () => {
  await global.__promisesDb?.close();
  global.__promisesDb = undefined;
  global.__promisesDbReady = undefined;
  if (existsSync(databasePath)) unlinkSync(databasePath);
});

describe('report retention migration', () => {
  it('migrates cascading legacy reports without losing an open case', async () => {
    const client = await db();
    const foreignKeys = await client.execute('PRAGMA foreign_key_list(reports)');
    for (const column of ['reporter_id', 'reported_user_id']) {
      expect(foreignKeys.rows.find(row => String(row.from) === column)?.on_delete).toBe('SET NULL');
    }

    await client.execute({
      sql: 'DELETE FROM users WHERE id = ?',
      args: ['bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'],
    });
    const report = await client.execute({
      sql: `SELECT reporter_id, reported_user_id, reporter_ref, reported_user_ref, reason
        FROM reports WHERE id = ?`,
      args: ['cccccccccccccccccccccccccccccccc'],
    });
    expect(report.rows).toHaveLength(1);
    expect(report.rows[0].reported_user_id).toBeNull();
    expect(String(report.rows[0].reported_user_ref)).toHaveLength(64);
    expect(report.rows[0].reason).toBe('Legacy open case');

    await client.execute({
      sql: `INSERT INTO reports (
          id, reporter_id, reported_user_id, reporter_ref, reported_user_ref,
          promise_id, reason, created_at, status
        ) VALUES (?, NULL, NULL, ?, ?, NULL, ?, ?, 'open')`,
      args: [
        'dddddddddddddddddddddddddddddddd',
        '1'.repeat(64),
        '2'.repeat(64),
        'Second deleted-account case',
        2,
      ],
    });
    await client.close();
    global.__promisesDb = undefined;
    global.__promisesDbReady = undefined;
    const reopened = await db();
    const retained = await reopened.execute('SELECT COUNT(*) AS count FROM reports');
    expect(Number(retained.rows[0].count)).toBe(2);
  });
});
