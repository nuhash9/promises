'use client';

import { useState, useTransition } from 'react';
import { generateInviteCode } from '@/lib/actions';

export default function InviteCodePanel() {
  const [inviteCode, setInviteCode] = useState('');
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  function generate() {
    setMessage('');
    startTransition(async () => {
      try {
        const result = await generateInviteCode();
        if (!result.success || !result.inviteCode) {
          setMessage(result.error || 'Could not make an invite code.');
          return;
        }
        setInviteCode(result.inviteCode);
        setExpiresAt(result.expiresAt || null);
      } catch {
        setMessage('Could not reach Promises. Check your connection and try again.');
      }
    });
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(inviteCode);
      setMessage('Code copied. Share it privately with one person you already know.');
    } catch {
      setMessage('Copy is unavailable here. Select the code and copy it manually.');
    }
  }

  return (
    <section className="rounded-[1.5rem] border border-[#d8d1c3] bg-[#fbf8f1] p-5 sm:p-6" aria-labelledby="invite-heading">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2f6b50]">Relationship consent</p>
          <h2 id="invite-heading" className="font-display mt-1 text-2xl font-bold text-[#183c2e]">Let someone propose to you.</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#56645c]">Make a one-time code and share it privately with one person you already know. It expires in seven days and works once.</p>
        </div>
        <button type="button" className="button-secondary shrink-0" onClick={generate} disabled={isPending}>{isPending ? 'Making code…' : 'Make invite code'}</button>
      </div>
      {inviteCode && (
        <div className="mt-5 flex flex-col gap-3 rounded-xl bg-[#183c2e] p-4 text-white sm:flex-row sm:items-center sm:justify-between">
          <div><span className="block text-xs text-[#d8e2dc]">One-time code</span><code className="mt-1 block select-all text-xl font-bold tracking-[0.12em] text-[#dfff76]">{inviteCode}</code>{expiresAt && <span className="mt-1 block text-xs text-[#d8e2dc]">Expires {new Date(expiresAt).toLocaleString()}</span>}</div>
          <button type="button" className="button-secondary" onClick={copyCode}>Copy code</button>
        </div>
      )}
      {message && <p className="mt-3 text-sm text-[#56645c]" role="status">{message}</p>}
    </section>
  );
}
