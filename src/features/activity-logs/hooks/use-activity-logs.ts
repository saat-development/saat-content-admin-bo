'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';

import { exportAuditLogs, fetchAuditLogs } from '../api/activity-logs-api';
import type { ActivityLogSummary, AuditLogExportParams, AuditLogListParams } from '../types';

const CONTENT_ENTITY_TYPES = ['CMS_SECTION', 'MEDIA_ASSET'];
const SYSTEM_ENTITY_TYPES = ['USER', 'SAATMENU_SETTING', 'SITE_SETTING'];

function startOfToday(): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfToday(): Date {
  const date = new Date();
  date.setHours(23, 59, 59, 999);
  return date;
}

async function countAuditLogs(params: Omit<AuditLogListParams, 'page' | 'limit'>): Promise<number> {
  const { meta } = await fetchAuditLogs({ ...params, limit: 1 });
  return meta.total;
}

async function countByEntityTypes(
  entityTypes: string[],
  params: Omit<AuditLogListParams, 'page' | 'limit' | 'entityType'>,
): Promise<number> {
  const counts = await Promise.all(
    entityTypes.map((entityType) => countAuditLogs({ ...params, entityType })),
  );
  return counts.reduce((sum, count) => sum + count, 0);
}

export function useActivityLogs(params: AuditLogListParams) {
  return useQuery({
    queryKey: ['activity-logs', 'list', params],
    queryFn: () => fetchAuditLogs(params),
    placeholderData: keepPreviousData,
  });
}

export function useActivityLogSummary() {
  return useQuery<ActivityLogSummary>({
    queryKey: ['activity-logs', 'summary'],
    queryFn: async () => {
      const [total, today, contentChanges, systemAuth] = await Promise.all([
        countAuditLogs({}),
        countAuditLogs({
          fromDate: startOfToday().toISOString(),
          toDate: endOfToday().toISOString(),
        }),
        countByEntityTypes(CONTENT_ENTITY_TYPES, {}),
        countByEntityTypes(SYSTEM_ENTITY_TYPES, {}),
      ]);

      return { total, today, contentChanges, systemAuth };
    },
    staleTime: 30 * 1000,
  });
}

export function useExportActivityLogs() {
  return useMutation({
    mutationFn: (params: AuditLogExportParams) => exportAuditLogs(params),
  });
}
