import { api } from '@/lib/api/axios-client';

import type {
  CmsSectionVersionDetail,
  CmsSectionVersionsApiResponse,
  RollbackCmsSectionPayload,
  RollbackCmsSectionResult,
} from '../types';

export async function fetchCmsSectionVersions(
  sectionId: string,
  params: { page?: number; limit?: number },
): Promise<CmsSectionVersionsApiResponse> {
  const response = await api.get<CmsSectionVersionsApiResponse>(
    `/admin/cms-sections/${sectionId}/versions`,
    {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      },
    },
  );

  return response.data;
}

export async function fetchCmsSectionVersion(
  sectionId: string,
  versionId: string,
): Promise<CmsSectionVersionDetail> {
  const response = await api.get<CmsSectionVersionDetail>(
    `/admin/cms-sections/${sectionId}/versions/${versionId}`,
  );

  return response.data;
}

export async function deleteCmsSectionVersion(sectionId: string, versionId: string): Promise<void> {
  await api.delete(`/admin/cms-sections/${sectionId}/versions/${versionId}`);
}

export async function rollbackCmsSectionVersion(
  sectionId: string,
  versionId: string,
  payload: RollbackCmsSectionPayload,
): Promise<RollbackCmsSectionResult> {
  const response = await api.post<RollbackCmsSectionResult>(
    `/admin/cms-sections/${sectionId}/versions/${versionId}/rollback`,
    payload,
  );

  return response.data;
}
