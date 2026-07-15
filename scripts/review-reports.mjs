import { createClient } from '@libsql/client/node';

const [command = 'list', reportId, status, ...noteParts] = process.argv.slice(2);
const url = process.env.TURSO_DATABASE_URL?.trim() || 'file:./data/promises.db';
const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
});

function requireReportId(value) {
  if (!/^[a-f0-9]{32}$/.test(value || '')) {
    throw new Error('Provide a valid 32-character report ID.');
  }
}

try {
  if (command === 'list') {
    const result = await client.execute(`SELECT
        r.id,
        datetime(r.created_at / 1000, 'unixepoch') AS created_utc,
        COALESCE(reporter.username, 'deleted:' || substr(r.reporter_ref, 1, 12)) AS reporter,
        COALESCE(reported.username, 'deleted:' || substr(r.reported_user_ref, 1, 12)) AS reported_account,
        r.promise_id,
        r.reason,
        r.status
      FROM reports r
      LEFT JOIN users reporter ON reporter.id = r.reporter_id
      LEFT JOIN users reported ON reported.id = r.reported_user_id
      WHERE r.status IN ('open', 'reviewing', 'escalated')
      ORDER BY r.created_at ASC`);
    console.table(result.rows.map(row => ({ ...row })));
    if (!result.rows.length) console.log('No open moderation reports.');
  } else if (command === 'review') {
    requireReportId(reportId);
    const result = await client.execute({
      sql: `UPDATE reports SET status = 'reviewing', reviewed_at = ?
        WHERE id = ? AND status = 'open'`,
      args: [Date.now(), reportId],
    });
    if (!result.rowsAffected) throw new Error('Open report not found.');
    console.log(`Report ${reportId} is now under review.`);
  } else if (command === 'resolve') {
    requireReportId(reportId);
    const allowed = new Set(['resolved_actioned', 'resolved_no_action', 'escalated']);
    if (!allowed.has(status)) {
      throw new Error('Resolution must be resolved_actioned, resolved_no_action, or escalated.');
    }
    const note = noteParts.join(' ').trim();
    if (!note || note.length > 500) throw new Error('Add a review note of 1–500 characters.');
    const result = await client.execute({
      sql: `UPDATE reports SET status = ?, reviewed_at = ?, review_note = ?
        WHERE id = ? AND status IN ('open', 'reviewing', 'escalated')`,
      args: [status, Date.now(), note, reportId],
    });
    if (!result.rowsAffected) throw new Error('Active report not found.');
    console.log(`Report ${reportId} updated to ${status}.`);
  } else {
    throw new Error('Usage: reports:review -- [list | review REPORT_ID | resolve REPORT_ID STATUS NOTE]');
  }
} finally {
  client.close();
}
