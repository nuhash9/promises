import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient, type Client } from '@libsql/client/node';

declare global {
  var __promisesDb: Client | undefined;
  var __promisesDbReady: Promise<void> | undefined;
}

function getDatabaseUrl(): string {
  return process.env.TURSO_DATABASE_URL?.trim() || 'file:./data/promises.db';
}

function ensureLocalDirectory(url: string): void {
  if (url !== 'file:./data/promises.db') return;
  mkdirSync(resolve(process.cwd(), 'data'), { recursive: true });
}

function createDatabaseClient(): Client {
  const url = getDatabaseUrl();
  ensureLocalDirectory(url);
  return createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
  });
}

async function migrate(client: Client): Promise<void> {
  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        password_salt TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        accepted_safety_at INTEGER NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS promises (
        id TEXT PRIMARY KEY,
        promiser_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        promisee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        description TEXT NOT NULL,
        success_criteria TEXT NOT NULL,
        why_it_matters TEXT,
        support_needed TEXT,
        change_plan TEXT,
        status TEXT NOT NULL CHECK (status IN (
          'proposed', 'active', 'awaiting_confirmation', 'kept',
          'needs_repair', 'repaired', 'declined', 'cancelled',
          'expired', 'no_shared_resolution'
        )),
        due_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        accepted_at INTEGER,
        submitted_at INTEGER,
        resolved_at INTEGER,
        self_outcome TEXT CHECK (self_outcome IS NULL OR self_outcome IN (
          'completed', 'partly_completed', 'unable', 'needs_change', 'waiting'
        )),
        self_note TEXT,
        recipient_perspective TEXT CHECK (
          recipient_perspective IS NULL OR recipient_perspective IN ('aligned', 'different_view')
        ),
        recipient_note TEXT,
        repair_plan TEXT,
        CHECK (promiser_id <> promisee_id)
      )`,
      `CREATE TABLE IF NOT EXISTS promise_events (
        id TEXT PRIMARY KEY,
        promise_id TEXT NOT NULL REFERENCES promises(id) ON DELETE CASCADE,
        actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        event_type TEXT NOT NULL,
        note TEXT,
        created_at INTEGER NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS blocks (
        blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (blocker_id, blocked_id),
        CHECK (blocker_id <> blocked_id)
      )`,
      `CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        reported_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        promise_id TEXT REFERENCES promises(id) ON DELETE SET NULL,
        reason TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'open'
      )`,
      `CREATE TABLE IF NOT EXISTS auth_rate_limits (
        rate_key TEXT PRIMARY KEY,
        attempts INTEGER NOT NULL,
        window_started_at INTEGER NOT NULL
      )`,
      'CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id)',
      'CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at)',
      'CREATE INDEX IF NOT EXISTS promises_promiser_idx ON promises(promiser_id, created_at DESC)',
      'CREATE INDEX IF NOT EXISTS promises_promisee_idx ON promises(promisee_id, created_at DESC)',
      'CREATE INDEX IF NOT EXISTS promises_status_due_idx ON promises(status, due_at)',
      'CREATE INDEX IF NOT EXISTS promise_events_promise_idx ON promise_events(promise_id, created_at)',
      'CREATE INDEX IF NOT EXISTS reports_status_idx ON reports(status, created_at)',
    ],
    'write',
  );
}

export async function db(): Promise<Client> {
  if (!global.__promisesDb) global.__promisesDb = createDatabaseClient();
  if (!global.__promisesDbReady) global.__promisesDbReady = migrate(global.__promisesDb);
  await global.__promisesDbReady;
  return global.__promisesDb;
}
