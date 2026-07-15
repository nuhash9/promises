import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy and retention' };

export default function PrivacyPage() {
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-6 sm:py-24">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2f6b50]">Privacy and retention</p>
      <h1 className="font-display mt-3 text-5xl font-bold text-[#183c2e]">Private by design, with an exit.</h1>
      <div className="mt-10 space-y-8 leading-7 text-[#536259]">
        <section><h2 className="font-display text-2xl font-bold text-[#183c2e]">What is stored</h2><p className="mt-3">Account handle and password verifier, active sessions, promise content and both participants’ perspectives, blocks, safety reports, one-time invite metadata, rate-limit counters, and a content-free lifecycle event log. Passwords and session tokens are not stored in readable form.</p></section>
        <section><h2 className="font-display text-2xl font-bold text-[#183c2e]">Who can see it</h2><p className="mt-3">Promise content is shown only to its two participants. Authorized moderators can access reports and the related record when needed for safety operations. We do not publish profiles, promise history, or reputation scores, and we do not sell personal data.</p></section>
        <section><h2 className="font-display text-2xl font-bold text-[#183c2e]">Retention</h2><p className="mt-3">Open promises remain until resolved or closed. Resolved promise content and lifecycle events are automatically removed after at most 365 days. Expired sessions, used or expired one-time codes, and stale rate-limit counters are cleaned automatically. Resolved safety reports are removed after at most 730 days. Open, reviewing, or escalated reports may be retained longer when reasonably necessary to investigate abuse or meet legal obligations.</p></section>
        <section><h2 className="font-display text-2xl font-bold text-[#183c2e]">Your controls</h2><p className="mt-3">Signed-in users can download a machine-readable export and permanently delete their account from Account and data. Deletion removes credentials, handles, direct account links, promise content, relationship data, and sessions. A still-active safety case keeps its reason, status, dates, and one-way pseudonymous case references so neither party can erase an unresolved report. An export includes people you blocked, but never reveals who may have blocked you.</p></section>
        <section><h2 className="font-display text-2xl font-bold text-[#183c2e]">Contact</h2><p className="mt-3">{supportEmail ? <>For access, correction, deletion, or privacy questions, email <a className="font-semibold underline underline-offset-4" href={`mailto:${supportEmail}`}>{supportEmail}</a>.</> : 'This deployment has no configured privacy contact and is not ready to accept participants.'}</p></section>
      </div>
    </div>
  );
}
