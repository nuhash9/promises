import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient, type Client } from '@libsql/client/node';
import { getProductionConfigurationError } from './config';
import { fingerprint } from './security';

declare global {
  var __promisesDb: Client | undefined;
  var __promisesDbReady: Promise<void> | undefined;
}

function getDatabaseUrl(): string {
  const configured = process.env.TURSO_DATABASE_URL?.trim();
  const configurationError = getProductionConfigurationError();
  if (configurationError) throw new Error(`PRODUCTION_CONFIGURATION_INVALID: ${configurationError}`);
  return configured || 'file:./data/promises.db';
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

async function addColumnIfMissing(
  client: Client,
  table: 'users' | 'promises' | 'reports',
  column: string,
  statement: string,
): Promise<void> {
  const columns = await client.execute(`PRAGMA table_info(${table})`);
  if (columns.rows.some(row => String(row.name) === column)) return;
  try {
    await client.execute(statement);
  } catch (error) {
    if (error instanceof Error && /duplicate column/i.test(error.message)) return;
    throw error;
  }
}

async function ensureReportRetentionSchema(client: Client): Promise<void> {
  const tx = await client.transaction('write');
  try {
    const columns = await tx.execute('PRAGMA table_info(reports)');
    const columnNames = new Set(columns.rows.map(row => String(row.name)));
    const foreignKeys = await tx.execute('PRAGMA foreign_key_list(reports)');
    const userReferencesSetNull = ['reporter_id', 'reported_user_id'].every(column =>
      foreignKeys.rows.some(row => String(row.from) === column && String(row.on_delete).toUpperCase() === 'SET NULL'),
    );
    if (columnNames.has('reporter_ref') && columnNames.has('reported_user_ref') && userReferencesSetNull) {
      await tx.commit();
      return;
    }

    const legacyReports = await tx.execute('SELECT * FROM reports');
    await tx.execute('DROP TABLE IF EXISTS reports_next');
    await tx.execute(`CREATE TABLE reports_next (
      id TEXT PRIMARY KEY,
      reporter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      reported_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      reporter_ref TEXT NOT NULL,
      reported_user_ref TEXT NOT NULL,
      promise_id TEXT REFERENCES promises(id) ON DELETE SET NULL,
      reason TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      reviewed_at INTEGER,
      review_note TEXT
    )`);
    for (const report of legacyReports.rows) {
      const reportId = String(report.id);
      const reporterId = report.reporter_id === null ? null : String(report.reporter_id);
      const reportedUserId = report.reported_user_id === null ? null : String(report.reported_user_id);
      const reporterRef = columnNames.has('reporter_ref') && report.reporter_ref
        ? String(report.reporter_ref)
        : fingerprint(`legacy-reporter:${reporterId || reportId}`);
      const reportedUserRef = columnNames.has('reported_user_ref') && report.reported_user_ref
        ? String(report.reported_user_ref)
        : fingerprint(`legacy-reported:${reportedUserId || reportId}`);
      await tx.execute({
        sql: `INSERT INTO reports_next (
            id, reporter_id, reported_user_id, reporter_ref, reported_user_ref,
            promise_id, reason, created_at, status, reviewed_at, review_note
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          reportId,
          reporterId,
          reportedUserId,
          reporterRef,
          reportedUserRef,
          report.promise_id === null ? null : String(report.promise_id),
          String(report.reason),
          Number(report.created_at),
          String(report.status),
          columnNames.has('reviewed_at') && report.reviewed_at !== null ? Number(report.reviewed_at) : null,
          columnNames.has('review_note') && report.review_note !== null ? String(report.review_note) : null,
        ],
      });
    }
    await tx.execute('DROP TABLE reports');
    await tx.execute('ALTER TABLE reports_next RENAME TO reports');
    await tx.execute('CREATE INDEX reports_status_idx ON reports(status, created_at)');
    await tx.execute(
      'CREATE UNIQUE INDEX reports_reporter_promise_idx ON reports(reporter_id, promise_id)',
    );
    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  }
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
        accepted_safety_at INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended'))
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
        creator_time_zone TEXT NOT NULL DEFAULT 'UTC',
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
      `CREATE TABLE IF NOT EXISTS relationship_invites (
        id TEXT PRIMARY KEY,
        recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        code_hash TEXT NOT NULL UNIQUE,
        expires_at INTEGER NOT NULL,
        used_at INTEGER,
        created_at INTEGER NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        reporter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        reported_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        reporter_ref TEXT NOT NULL,
        reported_user_ref TEXT NOT NULL,
        promise_id TEXT REFERENCES promises(id) ON DELETE SET NULL,
        reason TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        reviewed_at INTEGER,
        review_note TEXT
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
      `DELETE FROM reports
        WHERE reporter_id IS NOT NULL AND promise_id IS NOT NULL
          AND rowid NOT IN (
            SELECT MIN(rowid) FROM reports
            WHERE reporter_id IS NOT NULL AND promise_id IS NOT NULL
            GROUP BY reporter_id, promise_id
          )`,
      'CREATE UNIQUE INDEX IF NOT EXISTS reports_reporter_promise_idx ON reports(reporter_id, promise_id)',
      'CREATE INDEX IF NOT EXISTS rate_limits_window_idx ON auth_rate_limits(window_started_at)',
      'CREATE INDEX IF NOT EXISTS relationship_invites_recipient_idx ON relationship_invites(recipient_id, expires_at)',
    ],
    'write',
  );

  await addColumnIfMissing(
    client,
    'users',
    'status',
    "ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'",
  );
  await addColumnIfMissing(
    client,
    'promises',
    'creator_time_zone',
    "ALTER TABLE promises ADD COLUMN creator_time_zone TEXT NOT NULL DEFAULT 'UTC'",
  );
  await addColumnIfMissing(client, 'reports', 'reviewed_at', 'ALTER TABLE reports ADD COLUMN reviewed_at INTEGER');
  await addColumnIfMissing(client, 'reports', 'review_note', 'ALTER TABLE reports ADD COLUMN review_note TEXT');
  await ensureReportRetentionSchema(client);
}

export async function db(): Promise<Client> {
  if (!global.__promisesDb) global.__promisesDb = createDatabaseClient();
  if (!global.__promisesDbReady) global.__promisesDbReady = migrate(global.__promisesDb);
  await global.__promisesDbReady;
  return global.__promisesDb;
}
