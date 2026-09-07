'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import type { ProjectCode } from '@/lib/projects';

import {
  fetchIntegrationLogs,
  fetchSaatMenuConnectionConfig,
  testSaatMenuConnection,
} from '../api/integration-status-api';

const LOGS_LIMIT = 25;
const SUMMARY_LIMIT = 25;

export function useIntegrationSummaryLogs(project: ProjectCode) {
  return useQuery({
    queryKey: ['integration-status', 'logs', 'summary', project],
    queryFn: () => fetchIntegrationLogs(project, { page: 1, limit: SUMMARY_LIMIT }),
    staleTime: 30 * 1000,
  });
}

export function useIntegrationLogs(project: ProjectCode, page: number) {
  return useQuery({
    queryKey: ['integration-status', 'logs', 'history', project, page],
    queryFn: () => fetchIntegrationLogs(project, { page, limit: LOGS_LIMIT }),
    staleTime: 30 * 1000,
  });
}

export function useSaatMenuConnectionConfig(project: ProjectCode) {
  return useQuery({
    queryKey: ['integration-status', 'config', project],
    queryFn: () => fetchSaatMenuConnectionConfig(project),
    staleTime: 60 * 1000,
  });
}

export function useTestSaatMenuConnection(project: ProjectCode) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => testSaatMenuConnection(project),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['integration-status', 'config', project] });
      void queryClient.invalidateQueries({
        queryKey: ['integration-status', 'logs', 'summary', project],
      });
      void queryClient.invalidateQueries({
        queryKey: ['integration-status', 'logs', 'history', project],
      });
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Connection test failed';
      toast.error(message);
    },
  });
}

export function useIntegrationStatus(project: ProjectCode, logsPage: number) {
  const summaryLogs = useIntegrationSummaryLogs(project);
  const logs = useIntegrationLogs(project, logsPage);
  const config = useSaatMenuConnectionConfig(project);
  const testConnection = useTestSaatMenuConnection(project);

  const isLoading = summaryLogs.isLoading || logs.isLoading || config.isLoading;
  const isError = summaryLogs.isError || logs.isError || config.isError;

  const refreshAll = () => {
    void summaryLogs.refetch();
    void logs.refetch();
    void config.refetch();
  };

  return { summaryLogs, logs, config, testConnection, isLoading, isError, refreshAll };
}
