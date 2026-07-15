import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import AuthForm from './AuthForm';

export const metadata: Metadata = { title: 'Sign in' };

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  if (await getCurrentUser()) redirect('/');
  const { mode } = await searchParams;
  return (
    <div className="paper-texture min-h-[calc(100vh-140px)] px-5 py-12 sm:py-20">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1fr_28rem] lg:items-center">
        <section>
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#2f6b50]">A calmer accountability app</p>
          <h1 className="font-display max-w-xl text-5xl font-bold leading-[0.98] text-[#183c2e] sm:text-6xl">
            Clear agreements, without the public score.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-[#66736b]">
            Each person gets three commitment slots. Nothing is bought, transferred, or used as a verdict on character.
          </p>
        </section>
        <AuthForm initialMode={mode === 'register' ? 'register' : 'login'} />
      </div>
    </div>
  );
}
