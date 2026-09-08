import axios from 'axios';

import { api } from '@/lib/api/axios-client';
import type { ProjectCode } from '@/lib/projects';

import type { SiteSettings, UpdateSiteSettingsInput } from '../types';

export async function fetchSiteSettings(project: ProjectCode): Promise<SiteSettings | null> {
  try {
    const { data } = await api.get<SiteSettings>(`/admin/site-settings/${project}`);
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function updateSiteSettings(
  project: ProjectCode,
  input: UpdateSiteSettingsInput,
): Promise<SiteSettings> {
  const { data } = await api.patch<SiteSettings>(`/admin/site-settings/${project}`, input);
  return data;
}
