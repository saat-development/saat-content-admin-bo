import { notFound } from 'next/navigation';
import { DashboardContent } from '@/features/dashboard/components/dashboard-content';
import { resolveProjectSlug } from '@/lib/projects';

export default async function Page({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) {
    notFound();
  }

  return <DashboardContent slug={slug} />;
}
