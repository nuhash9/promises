'use client';

import { useId, useState, useTransition } from 'react';
import { createPromise } from '@/lib/actions';

function defaultDueDate(): string {
  const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  date.setMinutes(0, 0, 0);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function CreatePromiseForm({ availableCapacity }: { availableCapacity: number }) {
  const [promiseeUsername, setPromiseeUsername] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [description, setDescription] = useState('');
  const [successCriteria, setSuccessCriteria] = useState('');
  const [whyItMatters, setWhyItMatters] = useState('');
  const [supportNeeded, setSupportNeeded] = useState('');
  const [changePlan, setChangePlan] = useState('');
  const [dueAt, setDueAt] = useState(defaultDueDate);
  const [safetyAcknowledged, setSafetyAcknowledged] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isPending, startTransition] = useTransition();
  const prefix = useId();
  const creatorTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  if (availableCapacity <= 0) {
    return (
      <div className="rounded-[1.5rem] border border-[#d8d1c3] bg-[#fbf8f1] p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2f6b50]">All three slots are in use</p>
        <h2 className="font-display mt-2 text-3xl font-bold text-[#183c2e]">Let something close before adding more.</h2>
        <p className="mt-3 max-w-2xl leading-7 text-[#56645c]">The limit is a boundary against overcommitting, not a score to increase.</p>
      </div>
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    startTransition(async () => {
      try {
        const result = await createPromise({
          promiseeUsername,
          inviteCode,
          description,
          successCriteria,
          whyItMatters,
          supportNeeded,
          changePlan,
          dueAt: new Date(dueAt).getTime(),
          creatorTimeZone,
          safetyAcknowledged,
        });
        if (!result.success) {
          setError(result.error || 'Could not send this proposal');
          return;
        }
        setPromiseeUsername('');
        setInviteCode('');
        setDescription('');
        setSuccessCriteria('');
        setWhyItMatters('');
        setSupportNeeded('');
        setChangePlan('');
        setDueAt(defaultDueDate());
        setSafetyAcknowledged(false);
        setSuccess('Proposal sent. One slot is reserved until they respond or you withdraw it.');
      } catch {
        setError('Could not reach Promises. Check your connection and try again.');
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[1.75rem] border border-[#183c2e] bg-[#fbf8f1] p-5 shadow-[0_7px_0_#183c2e] sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2f6b50]">A promise starts as a proposal</p>
          <h2 className="font-display mt-2 text-3xl font-bold text-[#183c2e]">Make one clear promise.</h2>
        </div>
        <span className="w-fit rounded-full bg-[#dfff76] px-3 py-2 text-xs font-bold text-[#183c2e]">{availableCapacity} of 3 slots open</span>
      </div>

      {error && <div role="alert" className="mt-5 rounded-xl border border-[#e9b39f] bg-[#fff3ed] p-3 text-sm text-[#8d351d]">{error}</div>}
      {success && <div role="status" className="mt-5 rounded-xl border border-[#a8cbb8] bg-[#edf8f1] p-3 text-sm text-[#24583f]">{success}</div>}

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor={`${prefix}-person`}>Their exact handle</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-3.5 text-[#56645c]">@</span>
            <input id={`${prefix}-person`} className="field-input pl-9" value={promiseeUsername} onChange={event => setPromiseeUsername(event.target.value.toLowerCase().replace(/\s/g, ''))} maxLength={24} autoComplete="off" required />
          </div>
          <p className="field-help">For privacy, handles must match exactly.</p>
        </div>
        <div>
          <label className="field-label" htmlFor={`${prefix}-invite`}>Their one-time invite code</label>
          <input id={`${prefix}-invite`} className="field-input uppercase" value={inviteCode} onChange={event => setInviteCode(event.target.value.toUpperCase())} minLength={10} maxLength={48} autoComplete="off" placeholder="P-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX" required />
          <p className="field-help">Ask them to generate and share a code privately. It prevents handle mix-ups and unsolicited proposals.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor={`${prefix}-due`}>Check-in due</label>
          <input id={`${prefix}-due`} className="field-input" type="datetime-local" value={dueAt} onChange={event => setDueAt(event.target.value)} required />
          <p className="field-help">Entered in <span suppressHydrationWarning>{creatorTimeZone}</span>. There is a three-day grace period for access and life changes.</p>
        </div>
      </div>

      <div className="mt-5">
        <label className="field-label" htmlFor={`${prefix}-promise`}>I promise to…</label>
        <input id={`${prefix}-promise`} className="field-input" value={description} onChange={event => setDescription(event.target.value)} minLength={8} maxLength={180} placeholder="Send the final portfolio draft" required />
      </div>
      <div className="mt-5">
        <label className="field-label" htmlFor={`${prefix}-done`}>We will know it is done when…</label>
        <textarea id={`${prefix}-done`} className="field-input min-h-28 resize-y" value={successCriteria} onChange={event => setSuccessCriteria(event.target.value)} minLength={10} maxLength={500} placeholder="The PDF is in your inbox and opens without missing images." required />
        <p className="field-help">An observable definition helps both people avoid a painful argument later.</p>
      </div>

      <details className="mt-5 rounded-xl border border-[#d8d1c3] bg-white/50 p-4">
        <summary className="cursor-pointer text-sm font-bold text-[#183c2e]">Add context and a change plan <span className="font-normal text-[#56645c]">(recommended)</span></summary>
        <div className="mt-5 space-y-5">
          <div>
            <label className="field-label" htmlFor={`${prefix}-why`}>Why this matters</label>
            <textarea id={`${prefix}-why`} className="field-input resize-y" value={whyItMatters} onChange={event => setWhyItMatters(event.target.value)} maxLength={300} rows={2} />
          </div>
          <div>
            <label className="field-label" htmlFor={`${prefix}-support`}>Support that would help</label>
            <textarea id={`${prefix}-support`} className="field-input resize-y" value={supportNeeded} onChange={event => setSupportNeeded(event.target.value)} maxLength={300} rows={2} />
          </div>
          <div>
            <label className="field-label" htmlFor={`${prefix}-change`}>If circumstances change</label>
            <textarea id={`${prefix}-change`} className="field-input resize-y" value={changePlan} onChange={event => setChangePlan(event.target.value)} maxLength={300} rows={2} placeholder="I will check in early and propose a new date instead of disappearing." />
          </div>
        </div>
      </details>

      <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl bg-[#eee9df] p-4 text-sm leading-6 text-[#4f5e55]">
        <input className="mt-1 h-4 w-4 accent-[#183c2e]" type="checkbox" checked={safetyAcknowledged} onChange={event => setSafetyAcknowledged(event.target.checked)} required />
        <span>This is voluntary, safe to decline, and does not involve money, coercion, surveillance, or a high-stakes eligibility decision.</span>
      </label>
      <button className="button-primary mt-6 w-full sm:w-auto" type="submit" disabled={isPending}>{isPending ? 'Sending proposal…' : 'Propose promise · reserve 1 slot'}</button>
    </form>
  );
}
