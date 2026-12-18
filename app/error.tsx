'use client'; // error boundaries must be client components

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-extrabold text-slate-900">Something went wrong</h1>
      <p className="mt-3 text-slate-600">Please try again in a moment.</p>
      <button onClick={reset} className="mt-6 rounded-xl bg-rose-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-900">
        Try again
      </button>
    </div>
  );
}
