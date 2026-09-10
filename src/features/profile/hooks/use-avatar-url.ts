'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { fetchAvatarBlob } from '../api/profile-api';
import { avatarVersionQueryKey, useCurrentUserId } from './use-profile';

export function useAvatarUrl(hasAvatar: boolean): string | null {
  const userId = useCurrentUserId();
  const { data: version } = useQuery({
    queryKey: avatarVersionQueryKey(userId),
    queryFn: () => 0,
    initialData: 0,
    staleTime: Infinity,
  });

  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!hasAvatar) {
      return;
    }

    let objectUrl: string | null = null;
    let cancelled = false;

    void fetchAvatarBlob()
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setUrl(null);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [hasAvatar, version, userId]);

  return hasAvatar ? url : null;
}
