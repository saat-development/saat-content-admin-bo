import { api } from '@/lib/api/axios-client';
import type { ProjectCode } from '@/lib/projects';

import type { LanguageCode } from '../types';

export type SeoSettings = {
  id: string | null;
  project: ProjectCode;
  pagePath: string;
  language: LanguageCode;
  slug: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  openGraphTitle: string | null;
  openGraphDescription: string | null;
  openGraphImageId: string | null;
  openGraphImageUrl: string | null;
  canonicalUrl: string | null;
  robotsIndex: boolean;
  robotsFollow: boolean;
  includeInSitemap: boolean;
  updatedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type UpdateSeoSettingsInput = {
  slug: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  openGraphTitle: string | null;
  openGraphDescription: string | null;
  openGraphImageId: string | null;
  canonicalUrl: string | null;
  robotsIndex: boolean;
  robotsFollow: boolean;
  includeInSitemap: boolean;
};

export async function fetchSeoSettings(
  project: ProjectCode,
  pageKey: string,
  language: LanguageCode,
): Promise<SeoSettings> {
  const { data } = await api.get<SeoSettings>(`/admin/seo-settings/${project}/${pageKey}`, {
    params: { language },
  });
  return data;
}

export async function updateSeoSettings(
  project: ProjectCode,
  pageKey: string,
  language: LanguageCode,
  input: UpdateSeoSettingsInput,
): Promise<SeoSettings> {
  const { data } = await api.patch<SeoSettings>(
    `/admin/seo-settings/${project}/${pageKey}`,
    input,
    { params: { language } },
  );
  return data;
}
