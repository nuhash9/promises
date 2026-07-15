type Environment = NodeJS.ProcessEnv;

function isLocalOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
  } catch {
    return true;
  }
}

export function getProductionConfigurationIssues(env: Environment = process.env): string[] {
  if (env.NODE_ENV !== 'production') return [];

  const issues: string[] = [];

  const databaseUrl = env.TURSO_DATABASE_URL?.trim();
  if (!databaseUrl) {
    issues.push('database URL');
  } else if (databaseUrl.startsWith('file:')) {
    issues.push('remote database URL');
  } else if (!env.TURSO_AUTH_TOKEN?.trim()) {
    issues.push('database token');
  }

  const appUrl = env.NEXT_PUBLIC_APP_URL?.trim();
  if (!appUrl || isLocalOrigin(appUrl)) issues.push('canonical app URL');
  try {
    if (appUrl && new URL(appUrl).protocol !== 'https:') issues.push('HTTPS app URL');
  } catch {
    issues.push('valid app URL');
  }

  const betaInviteCode = env.BETA_INVITE_CODE?.trim() || '';
  if (betaInviteCode.length < 12 || betaInviteCode === 'local-beta-access') {
    issues.push('beta access code');
  }
  if (!env.VERCEL && !env.TRUSTED_CLIENT_IP_HEADER?.trim()) {
    issues.push('trusted client IP header');
  }
  if (!env.MODERATION_OWNER?.trim()) issues.push('moderation owner');
  if (!env.NEXT_PUBLIC_MODERATION_HOURS?.trim()) issues.push('published moderation coverage');
  if (!/^\S+@\S+\.\S+$/.test(env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || '')) {
    issues.push('support email');
  }
  try {
    const webhook = new URL(env.MODERATION_WEBHOOK_URL?.trim() || '');
    if (webhook.protocol !== 'https:') issues.push('HTTPS moderation webhook');
  } catch {
    issues.push('valid moderation webhook');
  }
  if ((env.MODERATION_WEBHOOK_SECRET?.trim().length || 0) < 24) {
    issues.push('moderation webhook secret');
  }
  if ((env.CRON_SECRET?.trim().length || 0) < 24) {
    issues.push('maintenance secret');
  }
  return [...new Set(issues)];
}

export function getProductionConfigurationError(env: Environment = process.env): string | null {
  const issues = getProductionConfigurationIssues(env);
  return issues.length ? issues.join(', ') : null;
}
