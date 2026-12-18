// src/components/FacilityCard.tsx
import Link from 'next/link';
import type { DirectoryFacility } from '@/lib/types';
import { OverallBadge } from './Scores';

export function FacilityCard({ facility }: { facility: DirectoryFacility }) {
  return (
    <li>
      <Link
        href={`/facilities/${facility.slug}`}
        className="block h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-rose-300 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-800"
      >
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-md bg-rose-50 px-2 py-1 uppercase tracking-wide text-rose-900">{facility.province}</span>
          <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-700">{facility.facilityType}</span>
          <span className="ml-auto rounded-full border border-slate-300 px-2 py-1 uppercase text-slate-700">
            {facility.postPriority}
          </span>
        </div>
        <h3 className="text-lg font-bold text-slate-900">{facility.name}</h3>
        <p className="mb-3 text-sm text-slate-600">{facility.district}</p>
        <p className="mb-3 text-sm text-slate-700">
          <span className="text-slate-500">Housing: </span>
          <span className="font-medium">
            {facility.typicalAccommodation ?? 'No housing reports yet'}
          </span>
        </p>
        <OverallBadge facility={facility} />
      </Link>
    </li>
  );
}
