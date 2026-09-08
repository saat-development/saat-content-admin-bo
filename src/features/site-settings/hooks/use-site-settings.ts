'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ProjectCode } from '@/lib/projects';

import { fetchSiteSettings, updateSiteSettings } from '../api/site-settings-api';
import type { UpdateSiteSettingsInput } from '../types';

export function useSiteSettings(project: ProjectCode) {
  return useQuery({
    queryKey: ['site-settings', project],
    queryFn: () => fetchSiteSettings(project),
    staleTime: 30 * 1000,
  });
}

export function useUpdateSiteSettings(project: ProjectCode) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateSiteSettingsInput) => updateSiteSettings(project, input),
    onSuccess: (data) => {
      queryClient.setQueryData(['site-settings', project], data);
    },
  });
}
