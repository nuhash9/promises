import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import LogoutButton from './LogoutButton';

function BrandMark() {
  return (
    <span aria-hidden="true" className="grid h-9 w-9 place-content-center gap-1 rounded-xl bg-[#183c2e] shadow-[0_3px_0_#0a2119]">
      <span className="h-0.5 w-4 rounded-full bg-[#dfff76]" />
      <span className="h-0.5 w-4 rounded-full bg-[#dfff76]" />
      <span className="h-0.5 w-4 rounded-full bg-[#dfff76]" />
    </span>
  );
}

export default async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-50 border-b border-[#d8d1c3]/90 bg-[#f4efe5]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3 rounded-lg" aria-label="Promises home">
          <BrandMark />
          <span className="font-display text-2xl font-bold text-[#183c2e]">Promises</span>
        </Link>
        {user ? (
          <div className="flex items-center gap-3 sm:gap-5">
            <span className="hidden text-sm text-[#56645c] sm:inline">@{user.username}</span>
            <Link href="/settings" className="text-sm font-semibold text-[#183c2e] underline underline-offset-4">Account</Link>
            <LogoutButton />
          </div>
        ) : (
          <Link href="/auth" className="button-primary">Sign in</Link>
        )}
      </div>
    </header>
  );
}
