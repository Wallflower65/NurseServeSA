// app/facilities/[slug]/page.tsx  (one indexable page per facility)
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ReviewCard } from '@/components/ReviewCard';
import { formatScore, reviewCountLabel } from '@/components/Scores';
import { getFacilityBySlug, getReviewsForFacility } from '@/lib/data/facilities';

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

export default async function FacilityPage({ params }: Props) {
  const { slug } = await params;
  const facility = await getFacilityBySlug(slug);
  if (!facility) notFound();
  const reviews = await getReviewsForFacility(facility.id);

  const scores = [
    { label: 'Overall', value: facility.avgOverall },
    { label: 'Learning', value: facility.avgLearning },
    { label: 'Senior support', value: facility.avgSupport },
    { label: 'Safety', value: facility.avgSafety },
    { label: 'Workload', value: facility.avgWorkload },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/" className="text-sm font-semibold text-rose-800 hover:underline">← All facilities</Link>

      <header className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-3 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-md bg-rose-50 px-2 py-1 uppercase tracking-wide text-rose-900">{facility.province}</span>
          <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-700">{facility.facilityType}</span>
          <span className="rounded-full border border-slate-300 px-2 py-1 uppercase text-slate-700">{facility.postPriority}</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900">{facility.name}</h1>
        <p className="text-slate-600">{facility.district}</p>
        <p className="mt-3 text-sm text-slate-700">
          <span className="text-slate-500">Typical housing: </span>
          <span className="font-semibold">{facility.typicalAccommodation ?? 'No housing reports yet'}</span>
        </p>

        <h2 className="mb-2 mt-6 text-sm font-bold uppercase tracking-wide text-slate-500">
          Average scores · {reviewCountLabel(facility.reviewCount)}
        </h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {scores.map((s) => (
            <div key={s.label} className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">{s.label}</dt>
              <dd className="text-xl font-extrabold text-slate-900">{formatScore(s.value)}</dd>
            </div>
          ))}
        </dl>
        {facility.avgOverall === null && (
          <p className="mt-3 text-sm text-slate-600">
            Averages appear once a facility has 3 reviews, so a single opinion is never presented as the whole picture.
          </p>
        )}

        <Link
          href={`/facilities/${facility.slug}/review`}
          className="mt-6 inline-block rounded-xl bg-rose-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-800 focus-visible:ring-offset-2"
        >
          Share your experience here
        </Link>
      </header>

      <section className="mt-8" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="mb-4 text-xl font-bold text-slate-900">Experiences</h2>
        {reviews.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">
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
