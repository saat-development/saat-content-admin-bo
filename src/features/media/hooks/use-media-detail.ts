'use client';

import { useQuery } from '@tanstack/react-query';

import { fetchMedia } from '../api/media-api';

import type { MediaDetail } from '../types';

export function useMediaDetail(id: string) {
  return useQuery<MediaDetail>({
    queryKey: ['media', 'detail', id],
    queryFn: () => fetchMedia(id),
    enabled: !!id,
  });
}
