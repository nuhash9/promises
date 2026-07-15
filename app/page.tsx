import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { getDashboard } from '@/lib/store';
import CreatePromiseForm from '@/components/CreatePromiseForm';
import PromiseList from '@/components/PromiseList';

function LandingPage() {
  return (
    <div>
      <section className="paper-texture px-5 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
          <div>
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-[#2f6b50]">Private accountability for two</p>
            <h1 className="font-display max-w-3xl text-5xl font-bold leading-[0.93] text-[#183c2e] sm:text-7xl">
              Make fewer promises. <span className="italic text-[#2f6b50]">Keep the ones that matter.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-[#66736b] sm:text-xl">
              Promises helps two people make a clear agreement, compare what happened, and repair when plans do not work out—without money, public scores, or shame.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/auth?mode=register" className="button-primary px-6">Start with three slots</Link>
              <a href="#how-it-works" className="text-sm font-bold text-[#183c2e] underline decoration-[#e97955] decoration-2 underline-offset-4">See how capacity works</a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -right-4 -top-5 flex gap-2" aria-hidden="true">
              {[0, 1, 2].map(item => <span key={item} className="h-3 w-14 rounded-full bg-[#dfff76] ring-1 ring-[#183c2e]" />)}
            </div>
            <div className="rotate-[-1.5deg] rounded-[2rem] border border-[#183c2e] bg-[#fbf8f1] p-6 shadow-[10px_12px_0_#183c2e] sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-[#66736b]">To <strong className="text-[#183c2e]">@maya</strong></p>
                <span className="rounded-full bg-[#dfff76] px-3 py-1.5 text-xs font-bold text-[#183c2e]">In motion</span>
              </div>
              <p className="font-display mt-7 text-3xl font-bold leading-tight text-[#183c2e]">Send the final portfolio draft</p>
              <div className="mt-5 rounded-xl border-l-4 border-[#dfff76] bg-white p-4 text-sm leading-6 text-[#536259]">
                <strong className="text-[#183c2e]">Done means:</strong> the PDF is in your inbox and opens without missing images.
              </div>
              <div className="mt-7 flex flex-wrap items-end justify-between gap-4 border-t border-[#d8d1c3] pt-5">
                <p className="text-xs leading-5 text-[#66736b]">Friday · 5:00 PM<br /><strong className="text-[#183c2e]">1 shared slot</strong></p>
                <span className="button-secondary">Share my check-in</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#183c2e] bg-[#183c2e] px-5 py-5 text-white">
        <div className="mx-auto grid max-w-6xl gap-3 text-center text-xs font-bold uppercase tracking-[0.12em] sm:grid-cols-4">
          <span>Mutual consent</span><span>Private by default</span><span>No money changes hands</span><span>Repair over punishment</span>
        </div>
      </section>

      <section id="how-it-works" className="px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#2f6b50]">The stakes economy, redesigned</p>
            <h2 className="font-display mt-3 text-4xl font-bold leading-tight text-[#183c2e] sm:text-5xl">Commitment should feel finite, not financial.</h2>
            <p className="mt-5 text-lg leading-8 text-[#66736b]">You get three slots. They cannot be bought, transferred, earned, lost, or displayed as status. Their only job is to make overcommitting visible.</p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              ['01', 'Make it unambiguous', 'Name who is counting on you, when you will check in, what “done” means, and what support would help.'],
              ['02', 'Agree freely', 'A proposal reserves your slot. The other person can accept or decline without cost, pressure, or a public mark.'],
              ['03', 'Compare, then repair', 'You report first. They record whether their view aligns. Different views open a repair step—not a payout or verdict.'],
            ].map(([number, title, copy]) => (
              <article key={number} className="rounded-[1.5rem] border border-[#d8d1c3] bg-[#fbf8f1] p-6">
                <span className="font-display text-4xl font-bold text-[#e97955]">{number}</span>
                <h3 className="font-display mt-6 text-2xl font-bold text-[#183c2e]">{title}</h3>
                <p className="mt-3 leading-7 text-[#66736b]">{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#dfff76] px-5 py-16 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2f6b50]">Your word is not a currency</p>
            <h2 className="font-display mt-2 max-w-2xl text-4xl font-bold text-[#183c2e]">No one profits when another person struggles.</h2>
          </div>
          <Link href="/auth?mode=register" className="button-primary shrink-0 px-6">Create a private account</Link>
        </div>
      </section>
    </div>
  );
}

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) return <LandingPage />;
  const dashboard = await getDashboard(user.id);
  if (!dashboard) return <LandingPage />;

  const attention = dashboard.promises.filter(promise =>
    (promise.status === 'proposed' && promise.promiseeId === user.id)
    || (promise.status === 'awaiting_confirmation' && promise.promiseeId === user.id)
    || promise.status === 'needs_repair',
  );
  const inMotion = dashboard.promises.filter(promise =>
    (promise.status === 'proposed' && promise.promiserId === user.id)
    || promise.status === 'active'
    || (promise.status === 'awaiting_confirmation' && promise.promiserId === user.id),
  );
  const history = dashboard.promises.filter(promise =>
    ['kept', 'repaired', 'declined', 'cancelled', 'expired', 'no_shared_resolution'].includes(promise.status),
  );
  const kept = dashboard.promises.filter(promise => promise.status === 'kept').length;
  const repairs = dashboard.promises.filter(promise => ['needs_repair', 'repaired'].includes(promise.status)).length;
  const availableCapacity = dashboard.capacityLimit - dashboard.usedCapacity;

  return (
    <div className="px-5 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-5xl">
        <section className="grid gap-6 rounded-[1.75rem] bg-[#183c2e] p-6 text-white sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#dfff76]">Your commitment practice</p>
            <h1 className="font-display mt-3 text-4xl font-bold leading-tight sm:text-5xl">Protect your word, <span className="italic">@{user.username}</span>.</h1>
            <p className="mt-4 max-w-2xl leading-7 text-[#d8e2dc]">Capacity is a boundary, not a reputation score. Use it where another person is truly counting on you.</p>
          </div>
          <div className="min-w-64 rounded-2xl bg-white/10 p-5">
            <div className="flex items-end justify-between gap-5"><strong className="font-display text-5xl text-[#dfff76]">{availableCapacity}</strong><span className="pb-1 text-sm text-[#d8e2dc]">of 3 slots open</span></div>
            <div className="mt-4 grid grid-cols-3 gap-2" aria-label={`${availableCapacity} of 3 promise slots available`}>
              {Array.from({ length: 3 }, (_, index) => <span key={index} className={`h-3 rounded-full border border-[#dfff76] ${index < availableCapacity ? 'bg-[#dfff76]' : 'bg-transparent'}`} />)}
            </div>
          </div>
        </section>

        <section aria-label="Private promise summary" className="mt-5 grid grid-cols-3 divide-x divide-[#d8d1c3] rounded-2xl border border-[#d8d1c3] bg-[#fbf8f1] p-4 text-center sm:p-5">
          <div><strong className="font-display block text-3xl text-[#183c2e]">{attention.length + inMotion.length}</strong><span className="text-xs text-[#66736b]">Open</span></div>
          <div><strong className="font-display block text-3xl text-[#183c2e]">{kept}</strong><span className="text-xs text-[#66736b]">Kept together</span></div>
          <div><strong className="font-display block text-3xl text-[#183c2e]">{repairs}</strong><span className="text-xs text-[#66736b]">Repair moments</span></div>
        </section>

        {attention.length > 0 && (
          <section className="mt-12">
            <div className="mb-5 flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e05e38]">Your response matters</p><h2 className="font-display mt-1 text-3xl font-bold text-[#183c2e]">Needs care</h2></div><span className="rounded-full bg-[#ffe1d6] px-3 py-1 text-xs font-bold text-[#79351f]">{attention.length}</span></div>
            <PromiseList promises={attention} currentUserId={user.id} />
          </section>
        )}

        <section className="mt-12"><CreatePromiseForm availableCapacity={availableCapacity} /></section>

        <section className="mt-14">
          <div className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2f6b50]">What is in motion</p><h2 className="font-display mt-1 text-3xl font-bold text-[#183c2e]">Open promises</h2></div>
          <PromiseList promises={inMotion} currentUserId={user.id} emptyMessage="Nothing is in motion. Leave room until one truly matters." />
        </section>

        {history.length > 0 && (
          <details className="mt-14 border-t border-[#d8d1c3] pt-7">
            <summary className="cursor-pointer font-display text-2xl font-bold text-[#183c2e]">Past promises <span className="ml-2 font-sans text-xs font-bold text-[#66736b]">{history.length}</span></summary>
            <div className="mt-5"><PromiseList promises={history} currentUserId={user.id} /></div>
          </details>
        )}
      </div>
    </div>
  );
}
