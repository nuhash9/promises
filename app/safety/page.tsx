import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Safety' };

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-6 sm:py-24">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2f6b50]">Safety and boundaries</p>
      <h1 className="font-display mt-3 text-5xl font-bold text-[#183c2e]">A promise is only useful when saying no is safe.</h1>
      <p className="mt-6 text-lg leading-8 text-[#66736b]">Promises is for voluntary, private commitments between adults who already know one another. Declining carries no penalty.</p>

      <div className="mt-12 space-y-8 leading-7 text-[#536259]">
        <section><h2 className="font-display text-2xl font-bold text-[#183c2e]">Do not use this app for</h2><p className="mt-3">Money, debt, gambling, employment, education, housing, insurance, immigration, medical treatment, legal obligations, surveillance, sexual demands, self-harm, illegal activity, threats, humiliation, or decisions about another person’s eligibility or safety.</p></section>
        <section><h2 className="font-display text-2xl font-bold text-[#183c2e]">Private does not mean consequence-free</h2><p className="mt-3">Only the two participants can read a promise in the product. Reports are stored for moderation. Do not enter passwords, financial information, precise locations, medical records, or content you would be unsafe sharing if an account were compromised.</p></section>
        <section><h2 className="font-display text-2xl font-bold text-[#183c2e]">If something feels coercive</h2><p className="mt-3">Decline it. Use the Safety control on any promise to block the other account and report the content. Blocking prevents new proposals in either direction. If you are in immediate danger, contact local emergency services or a trusted person outside this app.</p></section>
        <section><h2 className="font-display text-2xl font-bold text-[#183c2e]">What capacity means</h2><p className="mt-3">A slot is not money, trust, reputation, or a measure of character. It cannot be purchased, transferred, won, or lost. It simply limits how many commitments can be open at once.</p></section>
      </div>
    </div>
  );
}
