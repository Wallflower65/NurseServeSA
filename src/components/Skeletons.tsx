// src/components/Skeletons.tsx  (shown instantly while data loads)
export function DirectorySkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10" aria-busy="true" aria-label="Loading facilities">
      <div className="skeleton -mt-10 h-44 shadow-sm" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-72" />)}
      </div>
    </div>
  );
}

export function FacilitySkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8" aria-busy="true" aria-label="Loading facility">
      <div className="skeleton h-72" />
      <div className="skeleton mt-8 h-48" />
    </div>
  );
}
