// src/components/ReviewCard.tsx
import type { PublicReview } from '@/lib/types';
import { ScoreMeter } from './Scores';

const SCORES = [
  { key: 'overallRating', label: 'Overall' },
  { key: 'learningOppsRating', label: 'Learning' },
  { key: 'seniorSupportRating', label: 'Senior support' },
  { key: 'safetyFacilityRating', label: 'Safety' },
  { key: 'workloadRating', label: 'Workload balance' },
] as const;

export function ReviewCard({ review }: { review: PublicReview }) {
  // React escapes every piece of text, so review content can never run as HTML or script
  return (
    <article className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
      <header className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-800">
        <span className="font-display text-base font-bold text-ink-900">Placement {review.placementYear}</span>
        <span className="text-ink-500">Rotations: {review.departmentsRotated}</span>
        {review.isOlder && (
          <span className="rounded-full bg-gold-300/40 px-2.5 py-0.5 text-xs font-bold text-gold-600">
            Older review: things may have changed
          </span>
        )}
      </header>

      <dl className="mb-5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-paper p-4 sm:grid-cols-3 lg:grid-cols-5">
        {SCORES.map(({ key, label }) => (
          <div key={key}>
            <dt className="mb-1.5 flex items-baseline justify-between text-xs font-semibold text-ink-500">
              {label}
              <span className="font-display text-sm font-extrabold text-ink-900">{review[key]}/5</span>
            </dt>
            <dd><ScoreMeter value={review[key]} label={label} /></dd>
          </div>
        ))}
        <div className="col-span-2 sm:col-span-3 lg:col-span-5">
          <dt className="text-xs font-semibold text-ink-500">Housing</dt>
          <dd className="text-sm font-bold text-ink-900">{review.accommodationProvided}</dd>
        </div>
      </dl>

      <div className="space-y-3 text-sm leading-relaxed">
        <section className="rounded-xl border-l-4 border-crimson-700 bg-crimson-50 p-4">
          <h4 className="mb-1 font-display text-base font-bold text-crimson-900">Wish I knew before starting</h4>
          <p className="whitespace-pre-line text-ink-900">{review.wishIKnew}</p>
        </section>
        <section className="rounded-xl border-l-4 border-leaf-500 bg-leaf-50 p-4">
          <h4 className="mb-1 font-display text-base font-bold text-ink-900">Highlights</h4>
          <p className="whitespace-pre-line text-ink-900">{review.bestThing}</p>
        </section>
        <section className="rounded-xl border-l-4 border-gold-400 bg-gold-300/20 p-4">
          <h4 className="mb-1 font-display text-base font-bold text-ink-900">Challenges</h4>
          <p className="whitespace-pre-line text-ink-900">{review.biggestChallenge}</p>
        </section>
        {review.additionalNotes && (
          <section className="rounded-xl bg-paper p-4">
            <h4 className="mb-1 font-display text-base font-bold text-ink-900">Anything else</h4>
            <p className="whitespace-pre-line text-ink-900">{review.additionalNotes}</p>
          </section>
        )}
      </div>
    </article>
  );
}
