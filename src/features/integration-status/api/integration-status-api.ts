import axios from 'axios';

import { api } from '@/lib/api/axios-client';
import type { ProjectCode } from '@/lib/projects';

import type {
  IntegrationHealth,
  IntegrationLogsResponse,
  SaatMenuConnectionConfig,
} from '../types';

export async function testSaatMenuConnection(project: ProjectCode): Promise<IntegrationHealth> {
  const { data } = await api.post<IntegrationHealth>(
    `/admin/saatmenu-integration/${project}/test-connection`,
  );
  return data;
}

export async function fetchIntegrationLogs(
  project: ProjectCode,
  params: { page?: number; limit?: number } = {},
): Promise<IntegrationLogsResponse> {
  const { data } = await api.get<IntegrationLogsResponse>('/integration-monitoring/logs', {
    params: {
      project,
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });
  return data;
}

export async function fetchSaatMenuConnectionConfig(
  project: ProjectCode,
): Promise<SaatMenuConnectionConfig | null> {
  try {
    const { data } = await api.get<SaatMenuConnectionConfig>(`/admin/saatmenu-settings/${project}`);
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}
