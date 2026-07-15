import './globals.css';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: { default: 'Promises — Make fewer promises', template: '%s · Promises' },
  description: 'A private, repair-first way to make clear commitments with people who matter.',
  openGraph: {
    title: 'Promises',
    description: 'Make fewer promises. Keep the ones that matter.',
    type: 'website',
    siteName: 'Promises',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Promises — Make fewer promises. Keep the ones that matter.' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Promises',
    description: 'Make fewer promises. Keep the ones that matter.',
    images: ['/og.jpg'],
  },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f4efe5' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Header />
        <main id="main-content">{children}</main>
        <footer className="border-t border-[#d8d1c3] px-6 py-10">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 text-sm text-[#56645c] sm:flex-row sm:items-center sm:justify-between">
            <p>Private by default. No public scores. No transferable stakes.</p>
            <div className="flex items-center gap-5 font-semibold text-[#183c2e]"><span>Clarity · consent · repair</span><Link className="underline underline-offset-4" href="/privacy">Privacy</Link><Link className="underline underline-offset-4" href="/safety">Safety</Link></div>
          </div>
        </footer>
      </body>
    </html>
  );
}
