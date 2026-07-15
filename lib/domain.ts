import type { PromiseStatus, SelfOutcome } from '@/types';

export const CAPACITY_LIMIT = 3;
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const OUTCOME_RESPONSE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const ACTIVE_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

export const CAPACITY_STATUSES: PromiseStatus[] = [
  'proposed',
  'active',
  'awaiting_confirmation',
];

export const HISTORY_STATUSES: PromiseStatus[] = [
  'kept',
  'repaired',
  'declined',
  'cancelled',
  'expired',
  'no_shared_resolution',
];

export const SELF_OUTCOME_LABELS: Record<SelfOutcome, string> = {
  completed: 'Completed as agreed',
  partly_completed: 'Partly completed',
  unable: 'Unable to complete',
  needs_change: 'The agreement needs to change',
  waiting: 'Waiting on something outside my control',
};

export function getOutcomeStatus(
  selfOutcome: SelfOutcome,
  perspective: 'aligned' | 'different_view',
): 'kept' | 'needs_repair' {
  return selfOutcome === 'completed' && perspective === 'aligned'
    ? 'kept'
    : 'needs_repair';
}

export function isCapacityHoldingStatus(status: PromiseStatus): boolean {
  return CAPACITY_STATUSES.includes(status);
}
