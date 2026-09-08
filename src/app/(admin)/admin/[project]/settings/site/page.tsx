import { notFound } from 'next/navigation';
import { SiteSettingsContent } from '@/features/site-settings/components/site-settings-content';
import { resolveProjectSlug } from '@/lib/projects';

export default async function Page({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) {
    notFound();
  }

  return <SiteSettingsContent slug={slug} />;
}
