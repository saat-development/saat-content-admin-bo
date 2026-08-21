import { notFound } from 'next/navigation';

import { resolveProjectSlug } from '@/lib/projects';

import { CreateCmsSectionForm } from '@/features/cms/components/create-cms-section-form';

export default async function Page({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) notFound();

  return <CreateCmsSectionForm slug={slug} />;
}
