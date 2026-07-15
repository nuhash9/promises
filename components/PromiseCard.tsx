'use client';

import { useState, useSyncExternalStore, useTransition } from 'react';
import type { PromiseWithPeople, SelfOutcome } from '@/types';
import { ACTIVE_GRACE_MS, INVITE_TTL_MS, OUTCOME_RESPONSE_TTL_MS } from '@/lib/domain';
import {
  acceptPromise,
  blockUser,
  cancelPromise,
  declinePromise,
  endPromise,
  reportPromise,
  requestPromiseChanges,
  respondToOutcome,
  saveRepairPlan,
  submitOutcome,
} from '@/lib/actions';

interface PromiseCardProps {
  promise: PromiseWithPeople;
  currentUserId: string;
}

const STATUS_LABELS: Record<PromiseWithPeople['status'], string> = {
  proposed: 'Proposed',
  active: 'In progress',
  awaiting_confirmation: 'Compare perspectives',
  kept: 'Kept together',
  needs_repair: 'Follow-up open',
  repaired: 'Next step shared',
  declined: 'Declined',
  cancelled: 'Withdrawn',
  expired: 'Expired',
  no_shared_resolution: 'No shared resolution',
};

const OUTCOME_OPTIONS: Array<{ value: SelfOutcome; label: string }> = [
  { value: 'completed', label: 'Completed as agreed' },
  { value: 'partly_completed', label: 'Partly completed' },
  { value: 'unable', label: 'Unable to complete' },
  { value: 'needs_change', label: 'The agreement needs to change' },
  { value: 'waiting', label: 'Waiting on something outside my control' },
];

function formatDate(timestamp: number, timeZone?: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: new Date(timestamp).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
    timeZoneName: 'short',
  }).format(timestamp);
}

function outcomeLabel(outcome: SelfOutcome | null) {
  return OUTCOME_OPTIONS.find(option => option.value === outcome)?.label || 'Outcome shared';
}

function automaticCloseAt(promise: PromiseWithPeople): number | null {
  if (promise.status === 'proposed') return Math.min(promise.createdAt + INVITE_TTL_MS, promise.dueAt);
  if (promise.status === 'active') return promise.dueAt + ACTIVE_GRACE_MS;
  if (promise.status === 'awaiting_confirmation' && promise.submittedAt) {
    return promise.submittedAt + OUTCOME_RESPONSE_TTL_MS;
  }
  return null;
}

const subscribeToTimeZone = () => () => {};

export default function PromiseCard({ promise, currentUserId }: PromiseCardProps) {
  const [mode, setMode] = useState<'checkin' | 'respond' | 'repair' | 'report' | 'block' | 'end' | 'changes' | null>(null);
  const [selfOutcome, setSelfOutcome] = useState<SelfOutcome>('completed');
  const [note, setNote] = useState('');
  const [perspective, setPerspective] = useState<'aligned' | 'different_view'>('aligned');
  const [repairPlan, setRepairPlan] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isPending, startTransition] = useTransition();
  const viewerTimeZone = useSyncExternalStore(
    subscribeToTimeZone,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || promise.creatorTimeZone,
    () => promise.creatorTimeZone,
  );

  const isPromiser = promise.promiserId === currentUserId;
  const isPromisee = promise.promiseeId === currentUserId;
  const otherPerson = isPromiser ? promise.promisee : promise.promiser;
  const statusLabel = promise.status === 'declined' && promise.recipientNote
    ? 'Changes requested'
    : promise.status === 'needs_repair' && promise.recipientPerspective === 'different_view'
      ? 'Different perspectives'
      : promise.status === 'needs_repair' && promise.recipientPerspective === 'aligned'
        ? 'Not completed as agreed'
        : STATUS_LABELS[promise.status];
  const closesAt = automaticCloseAt(promise);

  const run = (action: () => Promise<{ success: boolean; error?: string }>, successMessage?: string) => {
    setError('');
    setSuccess('');
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.success) {
          setError(result.error || 'This action could not be completed');
          return;
        }
        setMode(null);
        if (result.error || successMessage) setSuccess(result.error || successMessage || 'Saved.');
      } catch {
        setError('Could not reach Promises. Check your connection and try again.');
      }
    });
  };

  const handleCheckIn = (event: React.FormEvent) => {
    event.preventDefault();
    run(() => submitOutcome(promise.id, selfOutcome, note), 'Your perspective was shared.');
  };

  const handleResponse = (event: React.FormEvent) => {
    event.preventDefault();
    run(() => respondToOutcome(promise.id, perspective, note), 'Your perspective was shared.');
  };

  const handleRepair = (event: React.FormEvent) => {
    event.preventDefault();
    run(() => saveRepairPlan(promise.id, repairPlan), 'Your optional next step was shared.');
  };

  const handleReport = (event: React.FormEvent) => {
    event.preventDefault();
    run(() => reportPromise(promise.id, note), 'Report received. Thank you for telling us.');
  };

  const handleChanges = (event: React.FormEvent) => {
    event.preventDefault();
    run(() => requestPromiseChanges(promise.id, note), 'Changes requested. This proposal is closed; they can send a revised one with a new code.');
  };

  return (
    <article className={`commitment-card status-${promise.status}`}>
      <div className="card-topline">
        <div className="relationship-line">
          <span className="avatar-dot" aria-hidden="true">{otherPerson.username.slice(0, 1).toUpperCase()}</span>
          <span>{isPromiser ? 'To' : 'From'} <strong>@{otherPerson.username}</strong></span>
        </div>
        <span className="status-pill">{statusLabel}</span>
      </div>

      <div className="card-copy">
        <h3>{promise.description}</h3>
        <div className="success-check">
          <span aria-hidden="true">✓</span>
          <p><strong>Clear when</strong> {promise.successCriteria}</p>
        </div>
      </div>

      {(promise.whyItMatters || promise.supportNeeded || promise.changePlan) && (
        <dl className="agreement-context">
          {promise.whyItMatters && <div><dt>Why it matters</dt><dd>{promise.whyItMatters}</dd></div>}
          {promise.supportNeeded && <div><dt>Support</dt><dd>{promise.supportNeeded}</dd></div>}
          {promise.changePlan && <div><dt>If things change</dt><dd>{promise.changePlan}</dd></div>}
        </dl>
      )}

      {promise.selfOutcome && (
        <div className="perspective-thread">
          <div>
            <span>@{promise.promiser.username} shared</span>
            <strong>{outcomeLabel(promise.selfOutcome)}</strong>
            {promise.selfNote && <p>{promise.selfNote}</p>}
          </div>
          {promise.recipientPerspective && (
            <div>
              <span>@{promise.promisee.username} {promise.recipientPerspective === 'aligned' ? 'agreed' : 'saw it differently'}</span>
              {promise.recipientNote && <p>{promise.recipientNote}</p>}
            </div>
          )}
        </div>
      )}

      {promise.repairPlan && (
        <div className="repair-note">
          <span className="eyebrow">Shared next step</span>
          <p>{promise.repairPlan}</p>
        </div>
      )}

      {promise.status === 'declined' && promise.recipientNote && (
        <div className="repair-note">
          <span className="eyebrow">Changes requested before agreement</span>
          <p>{promise.recipientNote}</p>
        </div>
      )}

      {error && <div className="form-message error-message" role="alert">{error}</div>}
      {success && <div className="form-message success-message" role="status">{success}</div>}

      {mode === 'checkin' && (
        <form className="inline-action-form" onSubmit={handleCheckIn}>
          <fieldset>
            <legend>What happened?</legend>
            <div className="choice-grid">
              {OUTCOME_OPTIONS.map(option => (
                <label key={option.value}>
                  <input type="radio" name={`outcome-${promise.id}`} value={option.value} checked={selfOutcome === option.value} onChange={() => setSelfOutcome(option.value)} />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label htmlFor={`self-note-${promise.id}`}>Add honest context</label>
          <textarea id={`self-note-${promise.id}`} value={note} onChange={event => setNote(event.target.value)} minLength={3} maxLength={500} rows={3} required />
          <div className="button-row"><button className="quiet-button" type="button" onClick={() => setMode(null)}>Cancel</button><button className="primary-button" type="submit" disabled={isPending}>Share my check-in</button></div>
        </form>
      )}

      {mode === 'respond' && (
        <form className="inline-action-form" onSubmit={handleResponse}>
          <fieldset>
            <legend>How does their account compare with yours?</legend>
            <div className="choice-grid two-choices">
              <label><input type="radio" name={`perspective-${promise.id}`} checked={perspective === 'aligned'} onChange={() => setPerspective('aligned')} /><span>Our perspectives align</span></label>
              <label><input type="radio" name={`perspective-${promise.id}`} checked={perspective === 'different_view'} onChange={() => setPerspective('different_view')} /><span>I see it differently</span></label>
            </div>
          </fieldset>
          <label htmlFor={`response-note-${promise.id}`}>Add your perspective</label>
          <textarea id={`response-note-${promise.id}`} value={note} onChange={event => setNote(event.target.value)} minLength={3} maxLength={500} rows={3} required />
          <p className="field-help">Only “completed as agreed” plus aligned perspectives becomes kept. A different view is recorded neutrally and never affects a score.</p>
          <div className="button-row"><button className="quiet-button" type="button" onClick={() => setMode(null)}>Cancel</button><button className="primary-button" type="submit" disabled={isPending}>Share perspective</button></div>
        </form>
      )}

      {mode === 'repair' && (
        <form className="inline-action-form" onSubmit={handleRepair}>
          <label htmlFor={`repair-${promise.id}`}>Optional: what would help next?</label>
          <textarea id={`repair-${promise.id}`} value={repairPlan} onChange={event => setRepairPlan(event.target.value)} minLength={10} maxLength={700} rows={3} placeholder="Offer a repair, replacement, new conversation, or honest closure." required />
          <div className="button-row"><button className="quiet-button" type="button" onClick={() => setMode(null)}>Cancel</button><button className="primary-button" type="submit" disabled={isPending}>Share a next step</button></div>
        </form>
      )}

      {mode === 'report' && (
        <form className="inline-action-form safety-form" onSubmit={handleReport}>
          <label htmlFor={`report-${promise.id}`}>What is unsafe or inappropriate?</label>
          <textarea id={`report-${promise.id}`} value={note} onChange={event => setNote(event.target.value)} minLength={5} maxLength={500} rows={3} required />
          <div className="button-row"><button className="quiet-button" type="button" onClick={() => setMode(null)}>Cancel</button><button className="danger-button" type="submit" disabled={isPending}>Send report</button></div>
        </form>
      )}

      {mode === 'changes' && (
        <form className="inline-action-form" onSubmit={handleChanges}>
          <label htmlFor={`changes-${promise.id}`}>What should be different before you agree?</label>
          <textarea id={`changes-${promise.id}`} value={note} onChange={event => setNote(event.target.value)} minLength={3} maxLength={500} rows={3} required />
          <p className="field-help">This closes the proposal and releases their slot. A revised agreement requires a fresh one-time code from you.</p>
          <div className="button-row"><button className="quiet-button" type="button" onClick={() => setMode(null)}>Cancel</button><button className="primary-button" type="submit" disabled={isPending}>Request changes</button></div>
        </form>
      )}

      {mode === 'block' && (
        <div className="inline-action-form safety-form">
          <p>Block @{otherPerson.username}? New proposals will be prevented and every shared open promise will close neutrally. Existing records remain in your private history.</p>
          <div className="button-row"><button className="quiet-button" type="button" onClick={() => setMode(null)}>Cancel</button><button className="danger-button" type="button" onClick={() => run(() => blockUser(otherPerson.id), `@${otherPerson.username} was blocked.`)} disabled={isPending}>Block account</button></div>
        </div>
      )}

      {mode === 'end' && (
        <div className="inline-action-form">
          <p>End this shared promise without assigning a score or deciding who was right? Both slots reopen immediately. To change the terms, close this version and make a fresh proposal both people can accept.</p>
          <div className="button-row"><button className="quiet-button" type="button" onClick={() => setMode(null)}>Keep it open</button><button className="danger-button" type="button" onClick={() => run(() => endPromise(promise.id), 'The promise was closed without a shared resolution.')} disabled={isPending}>End shared promise</button></div>
        </div>
      )}

      <div className="card-footer">
        <div className="commitment-meta">
          <span><strong>1</strong> promise slot</span>
          <span className="meta-divider" aria-hidden="true">•</span>
          <time dateTime={new Date(promise.dueAt).toISOString()} suppressHydrationWarning>
            Due {formatDate(promise.dueAt, viewerTimeZone)}
          </time>
          {viewerTimeZone !== promise.creatorTimeZone && <span suppressHydrationWarning>Set as {formatDate(promise.dueAt, promise.creatorTimeZone)} by @{promise.promiser.username}</span>}
          {closesAt && <><span className="meta-divider" aria-hidden="true">•</span><span suppressHydrationWarning>Auto-closes neutrally {formatDate(closesAt, viewerTimeZone)}</span></>}
        </div>

        <div className="button-row card-actions">
          {isPromisee && promise.status === 'proposed' && (
            <><button className="quiet-button" type="button" onClick={() => { setMode('changes'); setNote(''); }} disabled={isPending}>Request changes</button><button className="quiet-button" type="button" onClick={() => run(() => declinePromise(promise.id))} disabled={isPending}>Decline</button><button className="primary-button" type="button" onClick={() => run(() => acceptPromise(promise.id))} disabled={isPending}>Accept</button></>
          )}
          {isPromiser && promise.status === 'proposed' && <button className="quiet-button" onClick={() => run(() => cancelPromise(promise.id))} disabled={isPending}>Withdraw</button>}
          {isPromiser && promise.status === 'active' && <button className="primary-button" onClick={() => { setMode('checkin'); setNote(''); }}>Share what happened</button>}
          {isPromisee && promise.status === 'active' && <span className="waiting-copy">Waiting for @{promise.promiser.username} to check in</span>}
          {isPromisee && promise.status === 'awaiting_confirmation' && <button className="primary-button" onClick={() => { setMode('respond'); setNote(''); }}>Add my perspective</button>}
          {isPromiser && promise.status === 'awaiting_confirmation' && <span className="waiting-copy">Waiting for @{promise.promisee.username}</span>}
          {promise.status === 'needs_repair' && <button className="primary-button" onClick={() => setMode('repair')}>Share an optional next step</button>}
          {['active', 'awaiting_confirmation', 'needs_repair'].includes(promise.status) && <button className="quiet-button" type="button" onClick={() => setMode('end')}>End this promise</button>}
        </div>
      </div>

      <details className="card-safety-menu">
        <summary>Safety &amp; boundaries</summary>
        <div><button type="button" onClick={() => { setMode('report'); setNote(''); }}>Report this promise</button><button type="button" onClick={() => setMode('block')}>Block and close open promises with @{otherPerson.username}</button></div>
      </details>
    </article>
  );
}
