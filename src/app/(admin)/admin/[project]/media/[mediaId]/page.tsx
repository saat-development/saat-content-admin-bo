import { notFound } from 'next/navigation';

import { MediaDetailContent } from '@/features/media/components/media-detail-content';
import { resolveProjectSlug } from '@/lib/projects';

export default async function Page({
  params,
}: {
  params: Promise<{ project: string; mediaId: string }>;
}) {
  const { project, mediaId } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) {
    notFound();
  }

  return <MediaDetailContent slug={slug} mediaId={mediaId} />;
}
