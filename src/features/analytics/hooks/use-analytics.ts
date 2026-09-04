'use client';

import { useQuery, useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { getAnalyticsProvider } from '../api/analytics-api';
import type {
  AnalyticsDashboardResponse,
  AnalyticsDashboardParams,
  AnalyticsExportRequest,
  AnalyticsExportResponse,
  AnalyticsDateRange,
  AnalyticsProject,
} from '../types';

export function downloadAnalyticsExport(response: AnalyticsExportResponse): void {
  const blob = new Blob([response.data ?? ''], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = response.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function useAnalyticsDashboard(params: AnalyticsDashboardParams) {
  const provider = getAnalyticsProvider();

  return useQuery<AnalyticsDashboardResponse, Error>({
    queryKey: ['analytics', 'dashboard', params.project, params.dateRange],
    queryFn: () => provider.fetchDashboard(params),
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

export function useAnalyticsExport() {
  const provider = getAnalyticsProvider();

  return useMutation<AnalyticsExportResponse, Error, AnalyticsExportRequest>({
    mutationFn: (request) => provider.exportReport(request),
  });
}

export function useAnalyticsDateRange(defaultRange: AnalyticsDateRange = '30d') {
  const [dateRange, setDateRange] = useState<AnalyticsDateRange>(defaultRange);

  return { dateRange, setDateRange };
}

export function useProjectAnalytics(project: AnalyticsProject) {
  const [dateRange, setDateRange] = useState<AnalyticsDateRange>('30d');

  const dashboard = useAnalyticsDashboard({ project, dateRange });
  const exportMutation = useAnalyticsExport();

  const exportReport = (format: 'csv' | 'json' = 'csv') => {
    exportMutation.mutate(
      { project, dateRange, format },
      {
        onSuccess: downloadAnalyticsExport,
      },
    );
  };

  return {
    dateRange,
    setDateRange,
    dashboard,
    exportReport,
    isExporting: exportMutation.isPending,
    exportError: exportMutation.error,
    isExportSuccessful: exportMutation.isSuccess,
  };
}
