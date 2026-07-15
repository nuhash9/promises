'use client';

import { logout } from '@/lib/actions';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

export default function LogoutButton() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className="button-quiet min-h-10 px-4"
      disabled={isPending}
      onClick={() => startTransition(async () => { await logout(); router.push('/'); router.refresh(); })}
    >
      {isPending ? 'Signing out…' : 'Sign out'}
    </button>
  );
}
