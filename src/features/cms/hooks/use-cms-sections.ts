import { useQuery } from '@tanstack/react-query';
import type { ProjectCode } from '@/lib/projects';

import { fetchCmsSections, fetchCmsSectionStats } from '../api/cms-api';

export function useCmsSections(
  project: ProjectCode,
  params: {
    page?: number;
    limit?: number;
    status?: string;
  },
) {
  return useQuery({
    queryKey: ['cms-sections', project, params],
    queryFn: () => fetchCmsSections(project, params),
  });
}

export function useCmsSectionStats(project: ProjectCode) {
  return useQuery({
    queryKey: ['cms-section-stats', project],
    queryFn: () => fetchCmsSectionStats(project),
  });
}
