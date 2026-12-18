// src/components/ReviewCard.tsx
import type { PublicReview } from '@/lib/types';

const SCORES: { key: keyof PublicReview; label: string }[] = [
  { key: 'overallRating', label: 'Overall' },
  { key: 'learningOppsRating', label: 'Learning' },
  { key: 'seniorSupportRating', label: 'Support' },
  { key: 'safetyFacilityRating', label: 'Safety' },
  { key: 'workloadRating', label: 'Workload' },
];

export function ReviewCard({ review }: { review: PublicReview }) {
  // React escapes all text, so review content can never run as HTML or script
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <header className="mb-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <span className="font-semibold text-slate-900">Placement {review.placementYear}</span>
        <span>· Rotations: {review.departmentsRotated}</span>
        {review.isOlder && (
          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
            Older review: things may have changed
          </span>
        )}
      </header>

      <dl className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
        {SCORES.map(({ key, label }) => (
          <div key={key}>
            <dt className="text-slate-500">{label}</dt>
            <dd className="font-bold text-slate-900">{String(review[key])}/5</dd>
          </div>
        ))}
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-slate-500">Housing</dt>
          <dd className="font-bold text-slate-900">{review.accommodationProvided}</dd>
        </div>
      </dl>

      <div className="space-y-3 text-sm">
        <section className="rounded-xl bg-rose-50 p-3">
          <h4 className="font-bold text-rose-950">Wish I knew before starting</h4>
          <p className="whitespace-pre-line text-slate-800">{review.wishIKnew}</p>
        </section>
        <section className="rounded-xl bg-slate-50 p-3">
          <h4 className="font-bold text-slate-900">Highlights</h4>
          <p className="whitespace-pre-line text-slate-800">{review.bestThing}</p>
        </section>
        <section className="rounded-xl bg-slate-50 p-3">
          <h4 className="font-bold text-slate-900">Challenges</h4>
          <p className="whitespace-pre-line text-slate-800">{review.biggestChallenge}</p>
        </section>
        {review.additionalNotes && (
          <section className="rounded-xl bg-slate-50 p-3">
            <h4 className="font-bold text-slate-900">Anything else</h4>
            <p className="whitespace-pre-line text-slate-800">{review.additionalNotes}</p>
          </section>
        )}
      </div>
    </article>
  );
}
