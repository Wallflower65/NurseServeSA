// app/facilities/[slug]/page.tsx  (one indexable page per facility)
import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BedDouble, Building2, MapPin, PenLine } from 'lucide-react';
import { ReviewCard } from '@/components/ReviewCard';
import { ScoreMeter, formatScore, reviewCountLabel } from '@/components/Scores';
import { FacilitySkeleton } from '@/components/Skeletons';
import { getFacilityBySlug, getReviewsForFacility } from '@/lib/data/facilities';
import { PROVINCE_COLORS } from '@/lib/ui/provinces';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const f = await getFacilityBySlug(slug);
  if (!f) return { title: 'Facility not found' };
  const title = `${f.name} community service reviews`;
  const description =
    `Honest, anonymous Community Service experiences at ${f.name} (${f.district}, ${f.province}) ` +
    `from South African nurses. ${reviewCountLabel(f.reviewCount)}.`;
  return {
    title,
    description,
    alternates: { canonical: `/facilities/${f.slug}` },
    openGraph: { title, description, type: 'article', url: `/facilities/${f.slug}` },
  };
}

export default function FacilityPage({ params }: Props) {
  return (
    <Suspense fallback={<FacilitySkeleton />}>
      <FacilityContent params={params} />
    </Suspense>
  );
}

async function FacilityContent({ params }: Props) {
  const { slug } = await params;
  const facility = await getFacilityBySlug(slug);
  if (!facility) notFound();
  const reviews = await getReviewsForFacility(facility.id);
  const accent = PROVINCE_COLORS[facility.province];

  const scores = [
    { label: 'Overall', value: facility.avgOverall },
    { label: 'Learning', value: facility.avgLearning },
    { label: 'Senior support', value: facility.avgSupport },
    { label: 'Safety', value: facility.avgSafety },
    { label: 'Workload balance', value: facility.avgWorkload },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-bold text-crimson-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All facilities
      </Link>

      <header className="mt-4 overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        <div className="h-2 w-full" style={{ backgroundColor: accent }} aria-hidden="true" />
        <div className="p-6 sm:p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-800">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent }} aria-hidden="true" />
              {facility.province}
            </span>
            <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink-800">
              {facility.postPriority}
            </span>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-ink-900 sm:text-4xl">{facility.name}</h1>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-ink-800">
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-ink-500" aria-hidden="true" />{facility.district}</li>
            <li className="flex items-center gap-2"><Building2 className="h-4 w-4 text-ink-500" aria-hidden="true" />{facility.facilityType}</li>
            <li className="flex items-center gap-2"><BedDouble className="h-4 w-4 text-ink-500" aria-hidden="true" />{facility.typicalAccommodation ?? 'No housing reports yet'}</li>
          </ul>

          <h2 className="mb-3 mt-8 text-xs font-bold uppercase tracking-widest text-ink-500">
            Average scores · {reviewCountLabel(facility.reviewCount)}
          </h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {scores.map((s) => (
              <div key={s.label} className="rounded-xl bg-paper p-3.5">
                <dt className="text-xs font-semibold text-ink-500">{s.label}</dt>
                <dd className="mb-2 mt-0.5 font-display text-2xl font-extrabold text-ink-900">{formatScore(s.value)}</dd>
                <ScoreMeter value={s.value} label={s.label} />
              </div>
            ))}
          </dl>
          {facility.avgOverall === null && (
            <p className="mt-3 text-sm text-ink-500">
              Averages appear once a facility has 3 reviews, so a single opinion is never presented as the whole picture.
            </p>
          )}

          <Link
            href={`/facilities/${facility.slug}/review`}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-crimson-800 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-crimson-900"
          >
            <PenLine className="h-4 w-4" aria-hidden="true" /> Share your experience here
          </Link>
        </div>
      </header>

      <section className="mt-10" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="mb-4 font-display text-2xl font-extrabold text-ink-900">Experiences</h2>
        {reviews.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-ink-800">
            No one has shared an experience here yet. If you have worked at {facility.name}, you could
            be the first to help the next cohort.
          </p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
          </div>
        )}
      </section>
    </div>
  );
}
