import { api } from '@/lib/api/axios-client';

import type { AdminProfile, UpdateProfileInput } from '../types';

export async function fetchProfile(): Promise<AdminProfile> {
  const { data } = await api.get<AdminProfile>('/users/me');
  return data;
}

export async function updateProfile(input: UpdateProfileInput): Promise<AdminProfile> {
  const { data } = await api.patch<AdminProfile>('/users/me', input);
  return data;
}

export async function uploadAvatar(file: File): Promise<AdminProfile> {
  const form = new FormData();
  form.append('file', file);

  const { data } = await api.post<AdminProfile>('/users/me/avatar', form, {
    headers: { 'Content-Type': undefined },
  });

  return data;
}

export async function removeAvatar(): Promise<AdminProfile> {
  const { data } = await api.delete<AdminProfile>('/users/me/avatar');
  return data;
}

export async function fetchAvatarBlob(): Promise<Blob> {
  const { data } = await api.get<Blob>('/users/me/avatar', { responseType: 'blob' });
  return data;
}
