'use client';

import { useQuery } from '@tanstack/react-query';

import { FEATURES } from '@/lib/feature-flags';

import {
  fetchActionsToday,
  fetchCmsSectionStats,
  fetchMediaAssetCount,
  fetchRecentAuditLogs,
} from '../api/dashboard-api';

export function useDashboardData(project: string) {
  return useQuery({
    queryKey: ['dashboard', project],

    queryFn: async () => {
      const sectionStats = await fetchCmsSectionStats(project);
      const mediaAssetCount = await fetchMediaAssetCount(project);

      let recentActivity: Awaited<ReturnType<typeof fetchRecentAuditLogs>> = [];
      let actionsToday = 0;
      let auditError = false;
      let auditDisabled = false;

      if (FEATURES.auditLog) {
        try {
          recentActivity = await fetchRecentAuditLogs(project, 5);
        } catch {
          auditError = true;
        }

        try {
          actionsToday = await fetchActionsToday(project);
        } catch {
          auditError = true;
        }
      } else {
        auditDisabled = true;
      }

      return {
        sectionStats,
        mediaAssetCount,
        recentActivity,
        actionsToday,
        auditError,
        auditDisabled,
      };
    },
  });
}
