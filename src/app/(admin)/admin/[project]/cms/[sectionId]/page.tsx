import { notFound } from 'next/navigation';
import { resolveProjectSlug } from '@/lib/projects';
import { EditCmsSectionForm } from '@/features/cms/components/edit-cms-section-form';

export default async function Page({
  params,
}: {
  params: Promise<{ project: string; sectionId: string }>;
}) {
  const { project, sectionId } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) notFound();

  return <EditCmsSectionForm slug={slug} sectionId={sectionId} />;
}
