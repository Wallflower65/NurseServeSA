// src/components/Scores.tsx
import type { DirectoryFacility } from '@/lib/types';

export function formatScore(n: number | null): string {
  return n === null ? 'n/a' : n.toFixed(1);
}

export function reviewCountLabel(count: number): string {
  if (count === 0) return 'No reviews yet';
  return count === 1 ? '1 review' : `${count} reviews`;
}

/** Overall score for a card. Averages stay hidden until there are 3+ reviews, and we say so. */
export function OverallBadge({ facility }: { facility: DirectoryFacility }) {
  if (facility.avgOverall !== null) {
    return (
      <p className="text-sm text-slate-700">
        <span className="font-bold text-slate-900">{formatScore(facility.avgOverall)}</span>
        <span className="text-slate-500"> / 5 overall</span>
        <span className="text-slate-500"> · based on {reviewCountLabel(facility.reviewCount)}</span>
      </p>
    );
  }
  if (facility.reviewCount === 0) {
    return <p className="text-sm font-medium text-rose-800">Be the first to share an experience</p>;
  }
  return (
    <p className="text-sm text-slate-600">
      {reviewCountLabel(facility.reviewCount)} · <span className="text-slate-500">average shown from 3 reviews</span>
    </p>
  );
}
