import { api } from '@/lib/api/axios-client';

import type { AuditLogExportParams, AuditLogListParams, AuditLogListResponse } from '../types';

const API_BASE = '/admin/audit-logs';

export async function fetchAuditLogs(params: AuditLogListParams): Promise<AuditLogListResponse> {
  const { data } = await api.get<AuditLogListResponse>(API_BASE, { params });
  return data;
}

export async function exportAuditLogs(
  params: AuditLogExportParams,
): Promise<{ data: string; filename: string }> {
  const response = await api.get(`${API_BASE}/export`, {
    params,
    responseType: 'blob',
  });

  return {
    data: await (response.data as Blob).text(),
    filename: `activity-logs-export-${new Date().toISOString().slice(0, 10)}.csv`,
  };
}
