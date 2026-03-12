export interface User {
  id: string;
  username: string;
  trust: number; // currency
  createdAt: number;
}

export type PromiseStatus =
  | 'pending'
  | 'accepted'
  | 'broken_pending'
  | 'kept'
  | 'broken'
  | 'declined'
  | 'disputed'
  | 'expired';

export interface Promise {
  id: string;
  promiserId: string;
  promiseeId: string;
  description: string;
  stake: number; // amount the promiser locks when creating the promise
  status: PromiseStatus;
  createdAt: number;
  deadline: number;
  resolutionProposedAt?: number;
  disputeWindowEndsAt?: number;
  disputedAt?: number;
  resolvedAt?: number;
}

export interface AppState {
  users: User[];
  promises: Promise[];
  currentUser: User | null;
}
