const DEFAULT_WEBHOOK_TIMEOUT_MS = 5_000;

export type ModerationReadiness = {
  ready: boolean;
  owner: string | null;
  supportEmail: string | null;
  coverageWindow: string | null;
  webhookConfigured: boolean;
  issues: string[];
};

export type ModerationDeliveryResult =
  | { delivered: true }
  | { delivered: false; error: 'not_configured' | 'delivery_failed' };

function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function getWebhookUrl(): URL | null {
  const configured = process.env.MODERATION_WEBHOOK_URL?.trim();
  if (!configured) return null;

  try {
    const url = new URL(configured);
    return url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export function getModerationReadiness(): ModerationReadiness {
  const owner = process.env.MODERATION_OWNER?.trim() || null;
  const configuredSupportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null;
  const coverageWindow = process.env.NEXT_PUBLIC_MODERATION_HOURS?.trim() || null;
  const supportEmail = configuredSupportEmail && validEmail(configuredSupportEmail)
    ? configuredSupportEmail
    : null;
  const webhookUrl = getWebhookUrl();
  const issues: string[] = [];

  if (!process.env.MODERATION_WEBHOOK_URL?.trim()) {
    issues.push('MODERATION_WEBHOOK_URL is not configured');
  } else if (!webhookUrl) {
    issues.push('MODERATION_WEBHOOK_URL must be a valid HTTPS URL');
  }
  if (!owner) issues.push('MODERATION_OWNER is not configured');
  if (!coverageWindow) issues.push('NEXT_PUBLIC_MODERATION_HOURS is not configured');
  if (!configuredSupportEmail) {
    issues.push('NEXT_PUBLIC_SUPPORT_EMAIL is not configured');
  } else if (!supportEmail) {
    issues.push('NEXT_PUBLIC_SUPPORT_EMAIL is not a valid email address');
  }

  return {
    ready: issues.length === 0,
    owner,
    supportEmail,
    coverageWindow,
    webhookConfigured: Boolean(webhookUrl),
    issues,
  };
}

/**
 * Alerts the moderation owner after the report has been durably stored. The
 * report ID is the lookup key; promise text, participant IDs, and private notes
 * are intentionally excluded from the outbound payload.
 */
export async function notifyReportCreated(input: {
  reportId: string;
  reason: string;
}): Promise<ModerationDeliveryResult> {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) return { delivered: false, error: 'not_configured' };

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'user-agent': 'promises-moderation/1.0',
  };
  const secret = process.env.MODERATION_WEBHOOK_SECRET?.trim();
  if (secret) headers.authorization = `Bearer ${secret}`;

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        event: 'report.created',
        reportId: input.reportId,
        reason: input.reason,
        occurredAt: new Date().toISOString(),
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(DEFAULT_WEBHOOK_TIMEOUT_MS),
    });

    if (!response.ok) return { delivered: false, error: 'delivery_failed' };
    return { delivered: true };
  } catch {
    return { delivered: false, error: 'delivery_failed' };
  }
}
