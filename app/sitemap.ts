import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { getAllSlugs } from '@/lib/data/facilities';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // "build this per request, from the live database" (works with Cache Components)
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const slugs = await getAllSlugs();
  return [
    { url: base, changeFrequency: 'daily', priority: 1 },
    ...slugs.map((slug) => ({ url: `${base}/facilities/${slug}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
  ];
}
