import { describe, expect, it } from 'vitest';
import { getProductionConfigurationIssues } from './config';

const validProduction = {
  NODE_ENV: 'production' as const,
  TURSO_DATABASE_URL: 'libsql://promises.example.turso.io',
  TURSO_AUTH_TOKEN: 'database-token',
  NEXT_PUBLIC_APP_URL: 'https://promises.example',
  BETA_INVITE_CODE: 'a-long-private-beta-code',
  TRUSTED_CLIENT_IP_HEADER: 'x-real-ip',
  MODERATION_OWNER: 'Named moderator',
  NEXT_PUBLIC_MODERATION_HOURS: 'Weekdays, 9am–5pm Eastern',
  MODERATION_WEBHOOK_URL: 'https://alerts.example/report',
  MODERATION_WEBHOOK_SECRET: 'a-long-random-webhook-secret',
  CRON_SECRET: 'a-long-random-maintenance-secret',
  NEXT_PUBLIC_SUPPORT_EMAIL: 'safety@example.com',
};

describe('production configuration gate', () => {
  it('accepts a complete remote production configuration', () => {
    expect(getProductionConfigurationIssues(validProduction)).toEqual([]);
  });

  it('fails closed when controlled-beta and moderation settings are absent', () => {
    const issues = getProductionConfigurationIssues({ NODE_ENV: 'production' });
    expect(issues).toContain('database URL');
    expect(issues).toContain('beta access code');
    expect(issues).toContain('moderation owner');
    expect(issues).toContain('trusted client IP header');
  });

  it('rejects local databases in production deployments', () => {
    const local = {
      ...validProduction,
      TURSO_DATABASE_URL: 'file:/data/promises.db',
      TURSO_AUTH_TOKEN: '',
    };
    expect(getProductionConfigurationIssues(local)).toContain('remote database URL');
  });
});
