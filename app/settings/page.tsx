import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import DeleteAccountForm from '@/components/DeleteAccountForm';

export const metadata: Metadata = { title: 'Account and data' };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth');

  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-6 sm:py-24">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2f6b50]">Account and data</p>
      <h1 className="font-display mt-3 text-5xl font-bold text-[#183c2e]">Your data stays yours.</h1>
      <p className="mt-5 leading-7 text-[#56645c]">Export the information attached to @{user.username}, or permanently remove the account and its promise records.</p>

      <section className="mt-10 rounded-[1.5rem] border border-[#d8d1c3] bg-[#fbf8f1] p-6">
        <h2 className="font-display text-2xl font-bold text-[#183c2e]">Export</h2>
        <p className="mt-2 text-sm leading-6 text-[#56645c]">Downloads your account, promises, private perspectives, lifecycle events, blocks, and reports you submitted as JSON.</p>
        <a className="button-secondary mt-5" href="/api/export" download>Download my data</a>
      </section>

      <section className="mt-8 rounded-[1.5rem] border border-[#e9b39f] bg-[#fff8f4] p-6">
        <h2 className="font-display text-2xl font-bold text-[#79351f]">Delete account</h2>
        <p className="mt-2 text-sm leading-6 text-[#6f5147]">This permanently removes credentials, handle, sessions, promise content, relationship data, and direct account links. An unresolved safety case retains only its reason, status, dates, and one-way pseudonymous references so either party cannot erase it. This cannot be undone. Export first if you want a copy.</p>
        <DeleteAccountForm />
      </section>

      <p className="mt-8 text-sm text-[#56645c]">Read the <Link className="font-semibold underline underline-offset-4" href="/privacy">privacy and retention policy</Link>.</p>
    </div>
  );
}
