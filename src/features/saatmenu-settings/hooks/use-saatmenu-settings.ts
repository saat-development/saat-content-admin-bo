'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ProjectCode } from '@/lib/projects';

import {
  fetchSaatMenuSettings,
  testSaatMenuConnection,
  updateSaatMenuSettings,
} from '../api/saatmenu-settings-api';
import type { UpdateSaatMenuSettingsInput } from '../types';

export function useSaatMenuSettings(project: ProjectCode) {
  return useQuery({
    queryKey: ['saatmenu-settings', project],
    queryFn: () => fetchSaatMenuSettings(project),
    staleTime: 30 * 1000,
  });
}

export function useUpdateSaatMenuSettings(project: ProjectCode) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateSaatMenuSettingsInput) => updateSaatMenuSettings(project, input),
    onSuccess: (data) => {
      queryClient.setQueryData(['saatmenu-settings', project], data);
    },
  });
}

export function useTestSaatMenuConnection(project: ProjectCode) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => testSaatMenuConnection(project),
    onSuccess: () => {
      // The backend persists the test outcome onto the settings row
      // (latestConnectionStatus/lastCheckedAt), so refresh it too.
      void queryClient.invalidateQueries({ queryKey: ['saatmenu-settings', project] });
    },
  });
}
