import type { MetadataRoute } from 'next';
import { getAllSlugs } from '@/lib/data/facilities';

export const dynamic = 'force-dynamic'; // built from the live database, not at build time

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const slugs = await getAllSlugs();
  return [
    { url: base, changeFrequency: 'daily', priority: 1 },
    ...slugs.map((slug) => ({ url: `${base}/facilities/${slug}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
  ];
}
