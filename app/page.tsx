// app/page.tsx  (home: hero, search and filters)
// With Cache Components, anything that reads the URL or the database must sit inside
// <Suspense>. The static hero paints instantly; the directory streams in behind a skeleton.
import { Suspense } from 'react';
import Link from 'next/link';
import { Search, ShieldCheck, Users, HeartPulse } from 'lucide-react';
import { FacilityCard } from '@/components/FacilityCard';
import { PulseLine } from '@/components/Pulse';
import { DirectorySkeleton } from '@/components/Skeletons';
import { ScoreMeter } from '@/components/Scores';
import { getDirectory } from '@/lib/data/facilities';
import { parseFilters } from '@/lib/data/mappers';
import { FACILITY_TYPES, POST_PRIORITIES, PROVINCES } from '@/lib/domain';
import { PROVINCE_COLORS } from '@/lib/ui/provinces';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const input =
  'w-full rounded-xl border border-line bg-paper px-3.5 py-3 text-sm font-medium text-ink-900 placeholder:text-ink-500/70 focus:border-crimson-700 focus:bg-white';

export default function HomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <Hero />
      <Suspense fallback={<DirectorySkeleton />}>
        <Directory searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink-900 text-white">
      <div className="bg-dots absolute inset-0" aria-hidden="true" />
      <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-crimson-800/50 blur-3xl" aria-hidden="true" />
      <div className="absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-ink-700/60 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-40 pt-12 lg:grid-cols-[1.25fr_1fr] lg:pb-44 lg:pt-16">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-400/10 px-3.5 py-1.5 text-xs font-bold text-gold-300">
            <HeartPulse className="h-4 w-4" aria-hidden="true" />
            By South African nurses · For South African nurses
          </p>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
            Starting your Community Service journey is a{' '}
            <span className="text-gold-400">major milestone.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
            Don&apos;t choose in the dark. Read honest, anonymous experiences of safety, housing and senior
            support from nurses who have worked at the facility.
          </p>
          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-slate-200">
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-gold-400" aria-hidden="true" />Identity never published</li>
            <li className="flex items-center gap-2"><Users className="h-4 w-4 text-gold-400" aria-hidden="true" />Every review moderated</li>
          </ul>
        </div>

        {/* A clearly-labelled EXAMPLE so visitors instantly see what they will get */}
        <div className="hidden lg:block" aria-hidden="true">
          <div className="rotate-2 rounded-2xl border border-white/10 bg-white/10 p-5 shadow-2xl backdrop-blur">
            <p className="mb-4 text-[11px] font-bold uppercase tracking-widest text-gold-300">Example snapshot</p>
            <div className="space-y-3 text-sm">
              {[['Safety', 4], ['Senior support', 5], ['Learning', 4], ['Workload balance', 2]].map(([label, v]) => (
                <div key={label as string}>
                  <div className="mb-1 flex justify-between text-slate-200"><span>{label}</span><span className="font-bold">{v}/5</span></div>
                  <ScoreMeter value={v as number} label={label as string} />
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-lg bg-crimson-800/60 p-3 text-xs leading-relaxed text-crimson-100">
              “Wish I knew: night shifts are short-staffed. Bring your own stethoscope.”
            </p>
          </div>
        </div>
      </div>

      <PulseLine className="absolute inset-x-0 bottom-20 h-14 w-full opacity-90" />
    </section>
  );
}

async function Directory({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const isFiltered = Object.keys(filters).length > 0;

  const everything = await getDirectory({});
  const facilities = isFiltered ? await getDirectory(filters) : everything;
  const totalReviews = everything.reduce((sum, f) => sum + f.reviewCount, 0);
  const provincesCovered = new Set(everything.map((f) => f.province)).size;

  return (
    <div className="mx-auto max-w-6xl px-4">
      <form
        method="get"
        action="/"
        className="relative -mt-14 grid gap-4 rounded-2xl border border-line bg-white p-5 shadow-xl sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end"
      >
        <div>
          <label htmlFor="q" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-500">Facility or district</label>
          <input id="q" name="q" defaultValue={filters.q ?? ''} placeholder="e.g. Alexandra, Groote Schuur" className={input} />
        </div>
        <div>
          <label htmlFor="province" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-500">Province</label>
          <select id="province" name="province" defaultValue={filters.province ?? ''} className={input}>
            <option value="">All provinces</option>
            {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="type" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-500">Facility type</label>
          <select id="type" name="type" defaultValue={filters.facilityType ?? ''} className={input}>
            <option value="">All types</option>
            {FACILITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="priority" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-500">Setting</label>
          <select id="priority" name="priority" defaultValue={filters.postPriority ?? ''} className={input}>
            <option value="">Any setting</option>
            {POST_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-crimson-800 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-crimson-900 sm:col-span-2 lg:col-span-1">
          <Search className="h-4 w-4" aria-hidden="true" /> Search
        </button>
      </form>

      <nav aria-label="Browse by province" className="mt-6">
        <ul className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
          {PROVINCES.map((p) => {
            const active = filters.province === p;
            return (
              <li key={p} className="shrink-0">
                <Link
                  href={`/?province=${encodeURIComponent(p)}`}
                  aria-current={active ? 'true' : undefined}
                  className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-bold transition ${
                    active ? 'border-ink-900 bg-ink-900 text-white' : 'border-line bg-white text-ink-800 hover:border-ink-500'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PROVINCE_COLORS[p] }} aria-hidden="true" />
                  {p}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2" aria-live="polite">
        <h2 className="font-display text-2xl font-extrabold text-ink-900">
          {isFiltered ? 'Search results' : 'Facilities'}
        </h2>
        <p className="text-sm font-semibold text-ink-500">
          {facilities.length === 0
            ? 'No matches'
            : `${facilities.length} ${facilities.length === 1 ? 'facility' : 'facilities'}`}
          {!isFiltered && ` · ${totalReviews} ${totalReviews === 1 ? 'review' : 'reviews'} so far · ${provincesCovered} of 9 provinces`}
        </p>
      </div>

      {facilities.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-display text-xl font-bold text-ink-900">No facilities match that search</p>
          <p className="mt-1 text-ink-500">Try fewer filters or a shorter name.</p>
          <Link href="/" className="mt-4 inline-block font-bold text-crimson-700 hover:underline">Clear all filters</Link>
        </div>
      ) : (
        <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((f) => <FacilityCard key={f.id} facility={f} />)}
        </ul>
      )}
    </div>
  );
}
