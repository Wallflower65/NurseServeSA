// app/layout.tsx
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/plus-jakarta-sans';
import './globals.css';
import { Logo } from '@/components/Logo';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'NurseServe SA | Know before you serve', template: '%s | NurseServe SA' },
  description:
    'Honest, anonymous, moderated experiences of South African Community Service facilities, written by nurses who have worked there.',
  openGraph: {
    type: 'website',
    siteName: 'NurseServe SA',
    title: 'NurseServe SA | Know before you serve',
    description: 'Real experiences of Community Service facilities, from nurses who have been there.',
    locale: 'en_ZA',
  },
};

export const viewport: Viewport = { themeColor: '#0a1330' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <body className="min-h-screen antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:font-bold">
          Skip to content
        </a>
        <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" aria-label="NurseServe SA home"><Logo /></Link>
            <p className="hidden items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink-800 sm:flex">
              <ShieldCheck className="h-4 w-4 text-leaf-600" aria-hidden="true" />
              Anonymous · Moderated · By SA nurses
            </p>
          </div>
        </header>

        <main id="main">{children}</main>

        <footer className="mt-20 bg-ink-950 text-slate-300">
          <div className="mx-auto max-w-6xl px-4 py-10">
            <Logo tone="dark" />
            <p className="mt-5 max-w-3xl text-sm leading-relaxed">
              Reviews are the personal opinions of individual nurses. They are moderated, but they are not
              verified statements of fact by NurseServe SA. Contributor details are never published.
            </p>
            <p className="mt-4 text-xs text-slate-400">© NurseServe SA · Built by nurses, for nurses.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
