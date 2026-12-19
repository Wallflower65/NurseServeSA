// app/facilities/[slug]/review/page.tsx
import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ReviewForm } from '@/components/review/ReviewForm';
import { FacilitySkeleton } from '@/components/Skeletons';
import { getFacilityBySlug } from '@/lib/data/facilities';
import { MAX_YEARS_SINCE_PLACEMENT } from '@/lib/domain';
import { PROVINCE_COLORS } from '@/lib/ui/provinces';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const f = await getFacilityBySlug(slug);
  return {
    title: f ? `Share your experience at ${f.name}` : 'Facility not found',
    robots: { index: false, follow: false }, // a form is not something to put in search results
  };
}

export default function ReviewPage({ params }: Props) {
  return (
    <Suspense fallback={<FacilitySkeleton />}>
      <ReviewContent params={params} />
    </Suspense>
  );
}

async function ReviewContent({ params }: Props) {
  const { slug } = await params;
  const facility = await getFacilityBySlug(slug);
  if (!facility) notFound();

  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: MAX_YEARS_SINCE_PLACEMENT + 1 }, (_, i) => thisYear - i);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/facilities/${facility.slug}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-crimson-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to {facility.name}
      </Link>

      <header className="mb-6 mt-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-800">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PROVINCE_COLORS[facility.province] }} aria-hidden="true" />
          {facility.province} · {facility.district}
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-ink-900 sm:text-4xl">
          Share your experience at {facility.name}
        </h1>
        <p className="mt-2 text-ink-800">Anonymous, moderated, and about 60 seconds of your time. Thank you for helping the next cohort.</p>
      </header>

      <ReviewForm
        facilityId={facility.id}
        facilityName={facility.name}
        facilitySlug={facility.slug}
        years={years}
        turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''}
        siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}
      />
    </div>
  );
}
