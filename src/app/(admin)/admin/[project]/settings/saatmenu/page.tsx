import { notFound } from 'next/navigation';
import { SaatMenuSettingsContent } from '@/features/saatmenu-settings/components/saatmenu-settings-content';
import { resolveProjectSlug } from '@/lib/projects';

export default async function Page({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const slug = resolveProjectSlug(project);

  if (!slug) {
    notFound();
  }

  return <SaatMenuSettingsContent slug={slug} />;
}
