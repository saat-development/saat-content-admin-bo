'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import type { ProjectCode } from '@/lib/projects';

import { fetchCmsSections, fetchCmsSectionStats, reorderCmsSections } from '../api/cms-api';
import type { CmsSection, CmsSectioinReorderRayload } from '../types';

const ALL_SECTIONS_PAGE_SIZE = 100;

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

export function useAllCmsSections(project: ProjectCode) {
  return useQuery({
    queryKey: ['cms-sections', project, 'all'],
    queryFn: async (): Promise<CmsSection[]> => {
      const accumulated: CmsSection[] = [];
      let page = 1;
      let totalPages = 1;

      while (page <= totalPages) {
        const res = await fetchCmsSections(project, { page, limit: ALL_SECTIONS_PAGE_SIZE });
        accumulated.push(...res.data);
        totalPages = res.meta.totalPages;
        page += 1;
      }

      return accumulated;
    },
  });
}

export function useReorderCmsSections(project: ProjectCode) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CmsSectioinReorderRayload) => reorderCmsSections(payload),
    onSuccess: (updatedSections) => {
      queryClient.setQueryData<CmsSection[]>(['cms-sections', project, 'all'], (previous) => {
        if (!previous) return previous;
        const updatedById = new Map(updatedSections.map((section) => [section.id, section]));
        return previous.map((section) => updatedById.get(section.id) ?? section);
      });

      void queryClient.invalidateQueries({ queryKey: ['cms-sections', project] });
    },
    onError: (error: unknown) => {
      toast.error(error instanceof Error ? error.message : 'Failed to save order.');
    },
  });
}
