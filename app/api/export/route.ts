import { getCurrentUser } from '@/lib/auth';
import { getAccountExport } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: 'Authentication required' }, { status: 401 });
  }
  const data = await getAccountExport(user.id);
  const body = JSON.stringify(data, (_key, value) => typeof value === 'bigint' ? value.toString() : value, 2);
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="promises-${user.username}-export.json"`,
      'cache-control': 'private, no-store, max-age=0',
      'x-content-type-options': 'nosniff',
    },
  });
}
