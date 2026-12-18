// app/page.tsx  (home: search and filter)
import { FacilityCard } from '@/components/FacilityCard';
import { getDirectory } from '@/lib/data/facilities';
import { parseFilters } from '@/lib/data/mappers';
import { FACILITY_TYPES, POST_PRIORITIES, PROVINCES } from '@/lib/domain';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const field =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-800';

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const facilities = await getDirectory(filters);
  const filtered = Object.keys(filters).length > 0;

  return (
    <>
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <p className="mb-3 inline-block rounded-full border border-rose-900 bg-rose-950/60 px-3 py-1 text-xs font-semibold text-rose-200">
            By South African nurses · For South African nurses
          </p>
          <h1 className="max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">
            Starting your Community Service journey is a major milestone.
          </h1>
          <p className="mt-4 max-w-2xl text-slate-300">
            Don&apos;t choose in the dark. Read honest, anonymous experiences of safety, housing and senior
            support from nurses who have worked at the facility.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <form method="get" action="/" className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label htmlFor="q" className="mb-1 block text-xs font-semibold text-slate-700">Facility or district</label>
            <input id="q" name="q" defaultValue={filters.q ?? ''} placeholder="e.g. Alexandra, Groote Schuur" className={field} />
          </div>
          <div>
            <label htmlFor="province" className="mb-1 block text-xs font-semibold text-slate-700">Province</label>
            <select id="province" name="province" defaultValue={filters.province ?? ''} className={field}>
              <option value="">All provinces</option>
              {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="type" className="mb-1 block text-xs font-semibold text-slate-700">Facility type</label>
            <select id="type" name="type" defaultValue={filters.facilityType ?? ''} className={field}>
              <option value="">All types</option>
              {FACILITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="priority" className="mb-1 block text-xs font-semibold text-slate-700">Setting</label>
            <select id="priority" name="priority" defaultValue={filters.postPriority ?? ''} className={field}>
              <option value="">Rural, peri-urban, urban</option>
              {POST_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
            <button type="submit" className="rounded-xl bg-rose-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-800 focus-visible:ring-offset-2">
              Search
            </button>
            {filtered && (
              <a href="/" className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Clear filters
              </a>
            )}
          </div>
        </form>

        <p className="mt-6 text-sm text-slate-600" aria-live="polite">
          {facilities.length === 0
            ? 'No facilities match your search.'
            : `Showing ${facilities.length} ${facilities.length === 1 ? 'facility' : 'facilities'}${filtered ? '' : ', those with reviews first'}`}
        </p>

        {facilities.length > 0 && (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {facilities.map((f) => <FacilityCard key={f.id} facility={f} />)}
          </ul>
        )}
      </section>
    </>
  );
}
