// src/components/FacilityCard.tsx
// Every card has the SAME skeleton, so a grid of them always lines up:
// accent bar / province + setting / name (2 lines reserved) / district / type / housing / score.
import Link from 'next/link';
import { ArrowRight, BedDouble, Building2, MapPin } from 'lucide-react';
import type { DirectoryFacility } from '@/lib/types';
import { PROVINCE_COLORS } from '@/lib/ui/provinces';
import { OverallBadge } from './Scores';

export function FacilityCard({ facility }: { facility: DirectoryFacility }) {
  const accent = PROVINCE_COLORS[facility.province];
  return (
    <li className="h-full">
      <Link
        href={`/facilities/${facility.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
      >
        <span className="h-1.5 w-full" style={{ backgroundColor: accent }} aria-hidden="true" />
        <div className="flex flex-1 flex-col p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-800">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent }} aria-hidden="true" />
              {facility.province}
            </span>
            <span className="shrink-0 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink-800">
              {facility.postPriority}
            </span>
          </div>

          <h3 className="line-clamp-2 min-h-[3.25rem] font-display text-xl font-bold leading-snug text-ink-900 group-hover:text-crimson-800">
            {facility.name}
          </h3>

          <ul className="mt-2 space-y-1 text-sm text-ink-800">
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" /><span className="truncate">{facility.district}</span></li>
            <li className="flex items-center gap-2"><Building2 className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" /><span className="truncate">{facility.facilityType}</span></li>
            <li className="flex items-center gap-2"><BedDouble className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" /><span className="truncate">{facility.typicalAccommodation ?? 'No housing reports yet'}</span></li>
          </ul>

          <div className="mt-auto pt-5">
            <OverallBadge facility={facility} />
            <span className="mt-4 flex items-center gap-1 text-sm font-bold text-crimson-700">
              {facility.reviewCount > 0 ? 'Read experiences' : 'View facility'}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}
