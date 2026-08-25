import { notFound } from 'next/navigation';

import { resolveProjectSlug } from '@/lib/projects';

import { CmsPreviewContent } from '@/features/cms/components/cms-preview-content';

export default async function Page({
  params,
}: {
  params: Promise<{ project: string; sectionId: string }>;
}) {
  const { project, sectionId } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) notFound();

  return <CmsPreviewContent slug={slug} sectionId={sectionId} />;
}
