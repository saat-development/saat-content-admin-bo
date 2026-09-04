import { notFound } from 'next/navigation';
import { AnalyticsContent } from '@/features/analytics/components/analytics-content';
import { resolveProjectSlug } from '@/lib/projects';

export default async function Page({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) {
    notFound();
  }

  return <AnalyticsContent slug={slug} />;
}
