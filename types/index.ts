export interface User {
  id: string;
  username: string;
  createdAt: number;
}

export type PromiseStatus =
  | 'proposed'
  | 'active'
  | 'awaiting_confirmation'
  | 'kept'
  | 'needs_repair'
  | 'repaired'
  | 'declined'
  | 'cancelled'
  | 'expired'
  | 'no_shared_resolution';

export type SelfOutcome =
  | 'completed'
  | 'partly_completed'
  | 'unable'
  | 'needs_change'
  | 'waiting';

export type RecipientPerspective = 'aligned' | 'different_view';

export interface PromiseRecord {
  id: string;
  promiserId: string;
  promiseeId: string;
  description: string;
  successCriteria: string;
  whyItMatters: string | null;
  supportNeeded: string | null;
  changePlan: string | null;
  status: PromiseStatus;
  dueAt: number;
  creatorTimeZone: string;
  createdAt: number;
  acceptedAt: number | null;
  submittedAt: number | null;
  resolvedAt: number | null;
  selfOutcome: SelfOutcome | null;
  selfNote: string | null;
  recipientPerspective: RecipientPerspective | null;
  recipientNote: string | null;
  repairPlan: string | null;
}

export interface PromiseWithPeople extends PromiseRecord {
  promiser: User;
  promisee: User;
}

export interface DashboardData {
  user: User;
  promises: PromiseWithPeople[];
  usedCapacity: number;
  capacityLimit: number;
}

export interface ActionResult {
  success: boolean;
  error?: string;
}

export interface InviteCodeResult extends ActionResult {
  inviteCode?: string;
  expiresAt?: number;
}
