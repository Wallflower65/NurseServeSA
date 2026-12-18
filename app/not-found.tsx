import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-extrabold text-slate-900">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-slate-600">The facility may have been renamed or removed.</p>
      <Link href="/" className="mt-6 inline-block font-semibold text-rose-800 hover:underline">Back to all facilities</Link>
    </div>
  );
}
