// app/layout.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:p-2">
          Skip to content
        </a>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
            <Link href="/" className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-slate-900">NurseServe</span>
              <span className="rounded bg-rose-800 px-1.5 py-0.5 text-xs font-bold text-white">SA</span>
              <span className="hidden text-sm text-slate-500 sm:inline">Know before you serve</span>
            </Link>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="mt-16 border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-600">
            <p className="mb-2">
              Reviews are the personal opinions of individual nurses. They are moderated, but they are not
              verified statements of fact by NurseServe SA. Contributor details are never published.
            </p>
            <p>© {new Date().getFullYear()} NurseServe SA</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
