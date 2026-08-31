import { notFound } from 'next/navigation';

import { MediaLibraryContent } from '@/features/media/components/media-library-content';
import { resolveProjectSlug } from '@/lib/projects';

export default async function Page({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) {
    notFound();
  }

  return <MediaLibraryContent slug={slug} />;
}
