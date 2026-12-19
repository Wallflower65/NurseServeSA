import Link from 'next/link';
import { LogoMark } from '@/components/Logo';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <LogoMark className="mx-auto h-16 w-16 opacity-90" />
      <h1 className="mt-6 font-display text-3xl font-extrabold text-ink-900">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-ink-500">The facility may have been renamed or removed.</p>
      <Link href="/" className="mt-6 inline-block rounded-xl bg-crimson-800 px-6 py-3 text-sm font-extrabold text-white hover:bg-crimson-900">
        Back to all facilities
      </Link>
    </div>
  );
}
