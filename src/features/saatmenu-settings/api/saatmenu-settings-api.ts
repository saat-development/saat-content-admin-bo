import axios from 'axios';

import { api } from '@/lib/api/axios-client';
import type { ProjectCode } from '@/lib/projects';

import type {
  SaatMenuConnectionTestResult,
  SaatMenuSettings,
  UpdateSaatMenuSettingsInput,
} from '../types';

export async function fetchSaatMenuSettings(
  project: ProjectCode,
): Promise<SaatMenuSettings | null> {
  try {
    const { data } = await api.get<SaatMenuSettings>(`/admin/saatmenu-settings/${project}`);
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function updateSaatMenuSettings(
  project: ProjectCode,
  input: UpdateSaatMenuSettingsInput,
): Promise<SaatMenuSettings> {
  const { data } = await api.patch<SaatMenuSettings>(`/admin/saatmenu-settings/${project}`, input);
  return data;
}

export async function testSaatMenuConnection(
  project: ProjectCode,
): Promise<SaatMenuConnectionTestResult> {
  const { data } = await api.post<SaatMenuConnectionTestResult>(
    `/admin/saatmenu-integration/${project}/test-connection`,
  );
  return data;
}
