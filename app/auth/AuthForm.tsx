'use client';

import { useId, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { login, register } from '@/lib/actions';

export default function AuthForm({ initialMode = 'login' }: { initialMode?: 'login' | 'register' }) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [safetyAccepted, setSafetyAccepted] = useState(false);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const prefix = useId();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    startTransition(async () => {
      const result = mode === 'login'
        ? await login(username, password)
        : await register(username, password, safetyAccepted);
      if (!result.success) {
        setError(result.error || 'Something went wrong');
        return;
      }
      router.push('/');
      router.refresh();
    });
  }

  return (
    <section className="rounded-[1.75rem] border border-[#d8d1c3] bg-[#fbf8f1] p-6 shadow-[0_16px_50px_rgba(24,60,46,0.10)] sm:p-8">
      <div className="mb-7 grid grid-cols-2 rounded-full bg-[#ebe5d9] p-1" role="tablist" aria-label="Account action">
        {(['login', 'register'] as const).map(value => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => { setMode(value); setError(''); }}
            className={`rounded-full px-4 py-2.5 text-sm font-bold ${mode === value ? 'bg-white text-[#183c2e] shadow-sm' : 'text-[#66736b]'}`}
          >
            {value === 'login' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>
      <h2 className="font-display text-3xl font-bold text-[#183c2e]">{mode === 'login' ? 'Welcome back.' : 'Start with three slots.'}</h2>
      <p className="mt-2 text-sm leading-6 text-[#66736b]">{mode === 'login' ? 'Return to the commitments you share.' : 'Use a handle your people will recognize.'}</p>
      {error && <div role="alert" className="mt-5 rounded-xl border border-[#e9b39f] bg-[#fff3ed] p-3 text-sm text-[#8d351d]">{error}</div>}
      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label htmlFor={`${prefix}-username`} className="field-label">Handle</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-3.5 text-[#66736b]">@</span>
            <input
              id={`${prefix}-username`}
              className="field-input pl-9"
              value={username}
              onChange={event => setUsername(event.target.value.replace(/\s/g, '').toLowerCase())}
              autoComplete="username"
              minLength={3}
              maxLength={24}
              required
            />
          </div>
        </div>
        <div>
          <label htmlFor={`${prefix}-password`} className="field-label">Password</label>
          <input
            id={`${prefix}-password`}
            className="field-input"
            type="password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={10}
            maxLength={128}
            required
          />
          {mode === 'register' && <p className="field-help">Use at least 10 characters.</p>}
        </div>
        {mode === 'register' && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#d8d1c3] bg-white/60 p-4 text-sm leading-6 text-[#4f5e55]">
            <input className="mt-1 h-4 w-4 accent-[#183c2e]" type="checkbox" checked={safetyAccepted} onChange={event => setSafetyAccepted(event.target.checked)} required />
            <span>I am 18+ and will not use Promises for coercion, surveillance, money, medical treatment, employment, housing, or other high-stakes decisions.</span>
          </label>
        )}
        <button className="button-primary w-full" disabled={isPending} type="submit">
          {isPending ? 'One moment…' : mode === 'login' ? 'Sign in' : 'Create private account'}
        </button>
      </form>
      <p className="mt-5 text-center text-xs leading-5 text-[#66736b]">Handles are matched exactly and never listed publicly.</p>
    </section>
  );
}
