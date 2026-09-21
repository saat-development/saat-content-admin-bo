import { notFound } from 'next/navigation';

import { resolveProjectSlug } from '@/lib/projects';

import { CmsSectionsContent } from '@/features/cms/shared/components/cms-sections-content';

export default async function Page({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) notFound();

  return <CmsSectionsContent project={slug} />;
}
