// src/components/Scores.tsx
import type { DirectoryFacility } from '@/lib/types';

export function formatScore(n: number | null): string {
  return n === null ? 'n/a' : n.toFixed(1);
}

export function reviewCountLabel(count: number): string {
  if (count === 0) return 'No reviews yet';
  return count === 1 ? '1 review' : `${count} reviews`;
}

const barColor = (v: number) => (v >= 4 ? 'bg-leaf-500' : v >= 3 ? 'bg-gold-400' : 'bg-crimson-600');

/** Five small segments. In EVERY category a higher score is better (5 = best). */
export function ScoreMeter({ value, label }: { value: number | null; label: string }) {
  const filled = value === null ? 0 : Math.round(value);
  const spoken = value === null ? 'not enough reviews yet' : `${value.toFixed(1)} out of 5`;
  return (
    <span role="img" aria-label={`${label}: ${spoken}`} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={`h-2 w-full rounded-full ${value !== null && i <= filled ? barColor(value) : 'bg-sand'}`}
        />
      ))}
    </span>
  );
}

/** Overall score on a card. Averages stay hidden until 3+ reviews, and the card says so. */
export function OverallBadge({ facility }: { facility: DirectoryFacility }) {
  if (facility.avgOverall !== null) {
    return (
      <div>
        <ScoreMeter value={facility.avgOverall} label="Overall" />
        <p className="mt-2 text-sm text-ink-800">
          <span className="font-display text-lg font-extrabold text-ink-900">{formatScore(facility.avgOverall)}</span>
          <span className="text-ink-500"> / 5 · {reviewCountLabel(facility.reviewCount)}</span>
        </p>
      </div>
    );
  }
  return (
    <div>
      <ScoreMeter value={null} label="Overall" />
      <p className="mt-2 text-sm">
        {facility.reviewCount === 0 ? (
          <span className="font-semibold text-crimson-700">Be the first to share an experience</span>
        ) : (
          <span className="text-ink-800">
            {reviewCountLabel(facility.reviewCount)} <span className="text-ink-500">· score appears at 3 reviews</span>
          </span>
        )}
      </p>
    </div>
  );
}
