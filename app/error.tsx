'use client';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e05e38]">Something did not load</p>
      <h1 className="font-display mt-3 text-4xl font-bold text-[#183c2e]">Your promises are still private.</h1>
      <p className="mt-4 leading-7 text-[#66736b]">Try the request again. If the problem continues, pause before entering anything sensitive.</p>
      <button className="button-primary mt-7" type="button" onClick={reset}>Try again</button>
    </div>
  );
}
