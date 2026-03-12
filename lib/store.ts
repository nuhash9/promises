import { User, Promise, AppState } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;
const DISPUTE_WINDOW_MS = DAY_MS;
const RESOLUTION_GRACE_MS = DAY_MS;

// In-memory store (replace with database in production)
// This persists across requests during server runtime.
const defaultUsers: User[] = [
  { id: '1', username: 'alice', trust: 100, createdAt: Date.now() - DAY_MS },
  { id: '2', username: 'bob', trust: 100, createdAt: Date.now() - DAY_MS },
  { id: '3', username: 'charlie', trust: 100, createdAt: Date.now() - DAY_MS },
];

declare global {
  var __store: AppState | undefined;
}

function clearResolutionState(promise: Promise): void {
  promise.resolutionProposedAt = undefined;
  promise.disputeWindowEndsAt = undefined;
}

function getUser(store: AppState, userId: string): User | undefined {
  return store.users.find(user => user.id === userId);
}

function refundPromiser(store: AppState, promise: Promise, amount = promise.stake): void {
  const promiser = getUser(store, promise.promiserId);
  if (promiser) {
    promiser.trust += amount;
  }
}

function creditPromisee(store: AppState, promise: Promise, amount = promise.stake): void {
  const promisee = getUser(store, promise.promiseeId);
  if (promisee) {
    promisee.trust += amount;
  }
}

function debitUser(user: User | undefined, amount: number): void {
  if (!user) {
    return;
  }

  user.trust = Math.max(0, user.trust - amount);
}

function getDisputeLoss(stake: number): number {
  return Math.max(1, Math.ceil(stake * 0.1));
}

function finalizeExpired(store: AppState, promise: Promise, resolvedAt: number): void {
  refundPromiser(store, promise);
  promise.status = 'expired';
  promise.resolvedAt = resolvedAt;
  clearResolutionState(promise);
}

function finalizeBroken(store: AppState, promise: Promise, resolvedAt: number): void {
  creditPromisee(store, promise);
  promise.status = 'broken';
  promise.resolvedAt = resolvedAt;
  clearResolutionState(promise);
}

function applyTimeBasedTransitions(store: AppState): void {
  const now = Date.now();

  for (const promise of store.promises) {
    if (promise.status === 'pending' && now > promise.deadline) {
      finalizeExpired(store, promise, now);
      continue;
    }

    if (
      promise.status === 'accepted' &&
      now > promise.deadline + RESOLUTION_GRACE_MS
    ) {
      finalizeExpired(store, promise, now);
      continue;
    }

    if (
      promise.status === 'broken_pending' &&
      promise.disputeWindowEndsAt &&
      now > promise.disputeWindowEndsAt
    ) {
      finalizeBroken(store, promise, now);
    }
  }
}

function getStore(): AppState {
  if (!global.__store) {
    global.__store = {
      users: [...defaultUsers],
      promises: [],
      currentUser: null,
    };
  }

  applyTimeBasedTransitions(global.__store);
  return global.__store;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
}

// User operations
export function getUsers(): User[] {
  return getStore().users;
}

export function getUserById(id: string): User | undefined {
  return getStore().users.find(user => user.id === id);
}

export function getUserByUsername(username: string): User | undefined {
  return getStore().users.find(
    user => user.username.toLowerCase() === username.toLowerCase()
  );
}

export function createUser(username: string): User {
  const store = getStore();
  const newUser: User = {
    id: generateId(),
    username: username.toLowerCase(),
    trust: 100,
    createdAt: Date.now(),
  };

  store.users.push(newUser);
  return newUser;
}

export function updateUserTrust(userId: string, trust: number): void {
  const store = getStore();
  const user = store.users.find(existingUser => existingUser.id === userId);
  if (user) {
    user.trust = trust;
  }
}

// Promise operations
export function getPromises(): Promise[] {
  return getStore().promises;
}

export function getPromiseById(id: string): Promise | undefined {
  return getStore().promises.find(promise => promise.id === id);
}

export function getPromisesByUserId(userId: string): Promise[] {
  return getStore().promises.filter(
    promise => promise.promiserId === userId || promise.promiseeId === userId
  );
}

export function createPromise(
  promiserId: string,
  promiseeId: string,
  description: string,
  stake: number,
  deadline: number
): Promise {
  const store = getStore();

  const promiser = getUser(store, promiserId);
  if (promiser) {
    promiser.trust -= stake;
  }

  const newPromise: Promise = {
    id: generateId(),
    promiserId,
    promiseeId,
    description,
    stake,
    status: 'pending',
    createdAt: Date.now(),
    deadline,
  };

  store.promises.push(newPromise);
  return newPromise;
}

export function acceptPromise(promiseId: string, userId: string): Promise | null {
  const store = getStore();
  const promise = store.promises.find(existingPromise => existingPromise.id === promiseId);

  if (!promise || promise.promiseeId !== userId || promise.status !== 'pending') {
    return null;
  }

  promise.status = 'accepted';
  return promise;
}

export function declinePromise(promiseId: string, userId: string): Promise | null {
  const store = getStore();
  const promise = store.promises.find(existingPromise => existingPromise.id === promiseId);

  if (!promise || promise.promiseeId !== userId || promise.status !== 'pending') {
    return null;
  }

  refundPromiser(store, promise);
  promise.status = 'declined';
  promise.resolvedAt = Date.now();
  clearResolutionState(promise);
  return promise;
}

export function cancelPromise(promiseId: string, userId: string): Promise | null {
  const store = getStore();
  const promise = store.promises.find(existingPromise => existingPromise.id === promiseId);

  if (!promise || promise.promiserId !== userId || promise.status !== 'pending') {
    return null;
  }

  refundPromiser(store, promise);
  promise.status = 'declined';
  promise.resolvedAt = Date.now();
  clearResolutionState(promise);
  return promise;
}

export function markPromiseKept(promiseId: string, userId: string): Promise | null {
  const store = getStore();
  const promise = store.promises.find(existingPromise => existingPromise.id === promiseId);

  if (!promise || promise.promiseeId !== userId || promise.status !== 'accepted') {
    return null;
  }

  const promiser = getUser(store, promise.promiserId);
  const promisee = getUser(store, promise.promiseeId);
  const bonus = Math.floor(promise.stake * 0.5);

  if (promiser) {
    promiser.trust += promise.stake + bonus;
  }

  if (promisee) {
    promisee.trust += bonus;
  }

  promise.status = 'kept';
  promise.resolvedAt = Date.now();
  clearResolutionState(promise);
  return promise;
}

export function markPromiseBroken(promiseId: string, userId: string): Promise | null {
  const store = getStore();
  const promise = store.promises.find(existingPromise => existingPromise.id === promiseId);

  if (!promise || promise.promiseeId !== userId || promise.status !== 'accepted') {
    return null;
  }

  if (Date.now() < promise.deadline) {
    return null;
  }

  const proposedAt = Date.now();
  promise.status = 'broken_pending';
  promise.resolutionProposedAt = proposedAt;
  promise.disputeWindowEndsAt = proposedAt + DISPUTE_WINDOW_MS;
  return promise;
}

export function acceptBrokenPromise(promiseId: string, userId: string): Promise | null {
  const store = getStore();
  const promise = store.promises.find(existingPromise => existingPromise.id === promiseId);

  if (!promise || promise.promiserId !== userId || promise.status !== 'broken_pending') {
    return null;
  }

  finalizeBroken(store, promise, Date.now());
  return promise;
}

export function disputePromise(promiseId: string, userId: string): Promise | null {
  const store = getStore();
  const promise = store.promises.find(existingPromise => existingPromise.id === promiseId);

  if (!promise || promise.promiserId !== userId || promise.status !== 'broken_pending') {
    return null;
  }

  const resolvedAt = Date.now();
  const disputeLoss = getDisputeLoss(promise.stake);
  const promiserRefund = Math.max(0, promise.stake - disputeLoss);
  const promisee = getUser(store, promise.promiseeId);

  refundPromiser(store, promise, promiserRefund);
  debitUser(promisee, disputeLoss);

  promise.status = 'disputed';
  promise.disputedAt = resolvedAt;
  promise.resolvedAt = resolvedAt;
  clearResolutionState(promise);
  return promise;
}
