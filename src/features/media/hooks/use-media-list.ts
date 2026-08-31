'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchMediaList } from '../api/media-api';

import type { MediaListParams } from '../types';

export function useMediaList(params: MediaListParams) {
  return useQuery({
    queryKey: ['media', 'list', params],
    queryFn: () => fetchMediaList(params),
    placeholderData: keepPreviousData,
  });
}
