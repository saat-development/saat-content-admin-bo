import { notFound } from 'next/navigation';
import { IntegrationStatusContent } from '@/features/integration-status/components/integration-status-content';
import { resolveProjectSlug } from '@/lib/projects';

export default async function Page({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) {
    notFound();
  }

  return <IntegrationStatusContent slug={slug} />;
}
