import { applyTimeTransitions } from '@/lib/store';
import { secretsMatch } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const configuredSecret = process.env.CRON_SECRET?.trim();
  const authorization = request.headers.get('authorization') || '';
  const candidate = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!configuredSecret || configuredSecret.length < 24 || !secretsMatch(candidate, configuredSecret)) {
    return Response.json({ status: 'unauthorized' }, { status: 401 });
  }
  try {
    await applyTimeTransitions();
    return Response.json({ status: 'ok' }, { status: 200 });
  } catch {
    return Response.json({ status: 'unavailable' }, { status: 503 });
  }
}
