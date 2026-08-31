'use client';

import { useQuery } from '@tanstack/react-query';

import { fetchMediaSummary } from '../api/media-api';

export function useMediaSummary(project?: string) {
  return useQuery({
    queryKey: ['media', 'summary', project],
    queryFn: () => fetchMediaSummary(project),
  });
}
