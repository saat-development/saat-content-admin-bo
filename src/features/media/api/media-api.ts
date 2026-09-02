import { api } from '@/lib/api/axios-client';

import type {
  MediaAsset,
  MediaDetail,
  MediaListApiResponse,
  MediaListParams,
  MediaSummary,
  MediaUpdateInput,
  MediaUploadInput,
} from '../types';

export async function fetchMediaList(params: MediaListParams): Promise<MediaListApiResponse> {
  const response = await api.get<MediaListApiResponse>('/admin/media', {
    params,
  });

  return response.data;
}

export async function fetchMediaSummary(project?: string): Promise<MediaSummary> {
  const response = await api.get<MediaSummary>('/admin/media/summary', {
    params: project ? { project } : {},
  });

  return response.data;
}

export async function uploadMedia(input: MediaUploadInput): Promise<MediaAsset> {
  const form = new FormData();

  form.append('file', input.file);

  if (input.project) {
    form.append('project', input.project);
  }

  if (input.altText) {
    form.append('altText', input.altText);
  }

  if (input.caption) {
    form.append('caption', input.caption);
  }

  const response = await api.post<MediaAsset>('/admin/media', form, {
    headers: { 'Content-Type': undefined },
  });

  return response.data;
}

export async function fetchMedia(id: string): Promise<MediaDetail> {
  const response = await api.get<MediaDetail>(`/admin/media/${id}`);

  return response.data;
}

export async function updateMedia(id: string, input: MediaUpdateInput): Promise<MediaDetail> {
  const response = await api.patch<MediaDetail>(`/admin/media/${id}`, input);

  return response.data;
}

export async function deleteMedia(id: string): Promise<void> {
  await api.delete(`/admin/media/${id}`);
}

export async function replaceMediaFile(id: string, input: MediaUploadInput): Promise<MediaAsset> {
  const form = new FormData();

  form.append('file', input.file);

  const response = await api.patch<MediaAsset>(`/admin/media/${id}/file`, form, {
    headers: { 'Content-Type': undefined },
  });

  return response.data;
}
