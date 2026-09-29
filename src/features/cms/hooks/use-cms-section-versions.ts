import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  deleteCmsSectionVersion,
  fetchCmsSectionVersion,
  fetchCmsSectionVersions,
  rollbackCmsSectionVersion,
} from '../api/cms-versions-api';
import type { CmsSectionVersionsApiResponse, RollbackCmsSectionPayload } from '../types';

export function useCmsSectionVersions(sectionId: string, page: number, enabled = true) {
  return useQuery({
    queryKey: ['cms-section-versions', sectionId, page],
    queryFn: () => fetchCmsSectionVersions(sectionId, { page }),
    enabled: enabled && Boolean(sectionId),
  });
}

export function useCmsSectionVersion(sectionId: string, versionId: string | null) {
  return useQuery({
    queryKey: ['cms-section-version', sectionId, versionId],
    queryFn: () => fetchCmsSectionVersion(sectionId, versionId as string),
    enabled: Boolean(sectionId) && Boolean(versionId),
  });
}

export function useCmsSectionVersionRollback(sectionId: string) {
  const queryClient = useQueryClient();

  async function rollback(versionId: string, payload: RollbackCmsSectionPayload) {
    const result = await rollbackCmsSectionVersion(sectionId, versionId, payload);

    void queryClient.invalidateQueries({ queryKey: ['cms-section-versions', sectionId] });
    void queryClient.invalidateQueries({ queryKey: ['cms-section-version', sectionId] });

    return result;
  }

  return { rollback };
}

/** Same plain-async-wrapper shape as useCmsSectionVersionRollback, for the same reason. */
export function useCmsSectionVersionDelete(sectionId: string) {
  const queryClient = useQueryClient();

  async function remove(
    versionId: string,
    page: number,
  ): Promise<CmsSectionVersionsApiResponse | undefined> {
    await deleteCmsSectionVersion(sectionId, versionId);

    const queryKey = ['cms-section-versions', sectionId, page] as const;
    await queryClient.invalidateQueries({ queryKey, exact: true });
    return queryClient.getQueryData<CmsSectionVersionsApiResponse>(queryKey);
  }

  return { remove };
}
