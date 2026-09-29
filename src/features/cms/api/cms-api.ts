import { api } from '@/lib/api/axios-client';
import type { ProjectCode } from '@/lib/projects';

import type {
  CmsSection,
  CmsSectionCreatePayload,
  CmsSectionDetail,
  CmsSectionSavePayload,
  CmsSectionStats,
  CmsSectionStatus,
  CmsSectionsApiResponse,
  CmsSectionTranslationInput,
  CmsSectionUpdatePayload,
  CmsSectionWithTranslationsCreatePayload,
  LanguageCode,
  CmsSectioinReorderRayload,
} from '../types';

export async function fetchCmsSections(
  project: ProjectCode,
  params: {
    page?: number;
    limit?: number;
    status?: string;
    pageKey?: string;
  },
): Promise<CmsSectionsApiResponse> {
  const response = await api.get<CmsSectionsApiResponse>('/admin/cms-sections', {
    params: {
      project,
      page: params.page ?? 1,
      limit: params.limit ?? 8,
      ...(params.status ? { status: params.status } : {}),
      ...(params.pageKey ? { pageKey: params.pageKey } : {}),
    },
  });

  return response.data;
}

export async function fetchCmsSectionStats(project: ProjectCode): Promise<CmsSectionStats> {
  const [total, published, draft, hidden, archived] = await Promise.all([
    api.get<CmsSectionsApiResponse>('/admin/cms-sections', { params: { project, limit: 1 } }),
    api.get<CmsSectionsApiResponse>('/admin/cms-sections', {
      params: { project, status: 'PUBLISHED', limit: 1 },
    }),
    api.get<CmsSectionsApiResponse>('/admin/cms-sections', {
      params: { project, status: 'DRAFT', limit: 1 },
    }),
    api.get<CmsSectionsApiResponse>('/admin/cms-sections', {
      params: { project, status: 'HIDDEN', limit: 1 },
    }),
    api.get<CmsSectionsApiResponse>('/admin/cms-sections', {
      params: { project, status: 'ARCHIVED', limit: 1 },
    }),
  ]);

  return {
    total: total.data.meta.total,
    published: published.data.meta.total,
    draft: draft.data.meta.total,
    hidden: hidden.data.meta.total,
    archived: archived.data.meta.total,
  };
}

export async function createCmsSection(payload: CmsSectionCreatePayload): Promise<CmsSection> {
  const response = await api.post<CmsSection>('/admin/cms-sections', payload);
  return response.data;
}

/** One combined request that creates the section and upserts whichever translations are provided, in a single backend transaction that captures exactly one version snapshot. */
export async function createCmsSectionWithTranslations(
  payload: CmsSectionWithTranslationsCreatePayload,
): Promise<CmsSectionDetail> {
  const response = await api.post<CmsSectionDetail>(
    '/admin/cms-sections/with-translations',
    payload,
  );
  return response.data;
}

export async function upsertCmsSectionTranslation(
  sectionId: string,
  language: LanguageCode,
  payload: CmsSectionTranslationInput,
): Promise<CmsSectionTranslationInput> {
  const response = await api.put<CmsSectionTranslationInput>(
    `/admin/cms-sections/${sectionId}/translations/${language}`,
    payload,
  );
  return response.data;
}

export async function fetchCmsSectionById(sectionId: string): Promise<CmsSectionDetail> {
  const response = await api.get<CmsSectionDetail>(`/admin/cms-sections/${sectionId}`);
  return response.data;
}

export async function updateCmsSection(
  sectionId: string,
  payload: CmsSectionUpdatePayload,
): Promise<CmsSection> {
  const response = await api.patch<CmsSection>(`/admin/cms-sections/${sectionId}`, payload);
  return response.data;
}

/** One combined request that applies section field updates and upserts whichever translations are present, in a single backend transaction that captures exactly one version snapshot — this is what the edit form's Save button calls instead of 3 separate requests. */
export async function saveCmsSection(
  sectionId: string,
  payload: CmsSectionSavePayload,
): Promise<CmsSectionDetail> {
  const response = await api.patch<CmsSectionDetail>(
    `/admin/cms-sections/${sectionId}/save`,
    payload,
  );
  return response.data;
}

export async function updateCmsSectionStatus(
  sectionId: string,
  status: CmsSectionStatus,
): Promise<CmsSection> {
  const response = await api.patch<CmsSection>(`/admin/cms-sections/${sectionId}/status`, {
    status,
  });
  return response.data;
}

export async function deleteCmsSection(sectionId: string): Promise<void> {
  await api.delete(`/admin/cms-sections/${sectionId}`);
}

export async function reorderCmsSections(
  payload: CmsSectioinReorderRayload,
): Promise<CmsSection[]> {
  const response = await api.patch<CmsSection[]>('/admin/cms-sections/reorder', payload);
  return response.data;
}
