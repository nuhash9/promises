'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteMyAccount } from '@/lib/actions';

export default function DeleteAccountForm() {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (confirmation !== 'DELETE') {
      setError('Type DELETE to confirm.');
      return;
    }
    startTransition(async () => {
      try {
        const result = await deleteMyAccount(password);
        if (!result.success) {
          setError(result.error || 'Could not delete the account.');
          return;
        }
        router.push('/');
        router.refresh();
      } catch {
        setError('Could not reach Promises. Your account was not deleted; try again.');
      }
    });
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-4" aria-busy={isPending}>
      {error && <p role="alert" className="rounded-xl border border-[#e9b39f] bg-[#fff3ed] p-3 text-sm text-[#8d351d]">{error}</p>}
      <div><label className="field-label" htmlFor="delete-password">Current password</label><input id="delete-password" className="field-input" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} minLength={10} required /></div>
      <div><label className="field-label" htmlFor="delete-confirmation">Type DELETE</label><input id="delete-confirmation" className="field-input" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="off" required /></div>
      <button type="submit" className="button-danger" disabled={isPending}>{isPending ? 'Deleting…' : 'Permanently delete account'}</button>
    </form>
  );
}
