import { NextResponse } from 'next/server';
import { getProductionConfigurationIssues } from '@/lib/config';
import { db } from '@/lib/db';
import { getModerationReadiness } from '@/lib/moderation';

export const dynamic = 'force-dynamic';

export async function GET() {
  const configurationIssues = getProductionConfigurationIssues();
  const moderation = getModerationReadiness();
  if (configurationIssues.length || (process.env.NODE_ENV === 'production' && !moderation.ready)) {
    return NextResponse.json(
      { status: 'unavailable', check: 'configuration' },
      { status: 503 },
    );
  }
  try {
    const client = await db();
    await client.execute('SELECT 1');
    return NextResponse.json({ status: 'ok', checks: { database: 'ok', moderation: moderation.ready ? 'ok' : 'development' } }, { status: 200 });
  } catch {
    return NextResponse.json({ status: 'unavailable', check: 'database' }, { status: 503 });
  }
}
