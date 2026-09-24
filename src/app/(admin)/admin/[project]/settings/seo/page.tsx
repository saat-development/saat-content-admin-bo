import { notFound } from 'next/navigation';

import { PageSeoContent } from '@/features/cms/components/page-seo-content';
import { resolveProjectSlug } from '@/lib/projects';

export default async function Page({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) {
    notFound();
  }

  return <PageSeoContent slug={slug} />;
}
