import { api } from '@/lib/api/axios-client';

import type {
  AuditLogsApiResponse,
  CmsSectionsApiResponse,
  MediaListApiResponse,
} from '../types';

async function getSectionCount(project: string, status?: string): Promise<number> {
  const response = await api.get<CmsSectionsApiResponse>('/admin/cms-sections', {
    params: {
      project: project,
      limit: 1,
      ...(status ? { status } : {}),
    },
  });

  return response.data.meta.total;
}

export async function fetchCmsSectionStats(project: string) {
  const total = await getSectionCount(project);
  const draft = await getSectionCount(project, 'DRAFT');
  const published = await getSectionCount(project, 'PUBLISHED');
  const hidden = await getSectionCount(project, 'HIDDEN');
  const archived = await getSectionCount(project, 'ARCHIVED');

  return { total, draft, published, hidden, archived };
}

export async function fetchMediaAssetCount(project: string): Promise<number> {
  const response = await api.get<MediaListApiResponse>('/admin/media', {
    params: { project: project, limit: 1 },
  });

  return response.data.meta.total;
}

export async function fetchRecentAuditLogs(project: string, limit: number) {
  const response = await api.get<AuditLogsApiResponse>('/admin/audit-logs', {
    params: { project: project, limit: limit },
  });

  return response.data.data;
}

export async function fetchActionsToday(project: string): Promise<number> {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const response = await api.get<AuditLogsApiResponse>('/admin/audit-logs', {
    params: {
      project: project,
      fromDate: startOfToday.toISOString(),
      limit: 1,
    },
  });

  return response.data.meta.total;
}
