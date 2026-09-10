'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import {
  getAccessToken,
  getAccessTokenClaims,
  subscribeToAuthStorage,
} from '@/lib/auth/token-storage';

import { fetchProfile, removeAvatar, updateProfile, uploadAvatar } from '../api/profile-api';
import type { UpdateProfileInput } from '../types';

function readUserId(): string | null {
  const token = getAccessToken();
  if (!token) return null;
  return getAccessTokenClaims(token)?.sub ?? null;
}

export function useCurrentUserId(): string | null {
  return useSyncExternalStore(subscribeToAuthStorage, readUserId, () => null);
}

export function profileQueryKey(userId: string | null) {
  return ['profile', userId] as const;
}

export function avatarVersionQueryKey(userId: string | null) {
  return ['profile', userId, 'avatarVersion'] as const;
}

export function useProfile() {
  const userId = useCurrentUserId();

  return useQuery({
    queryKey: profileQueryKey(userId),
    queryFn: fetchProfile,
    enabled: userId !== null,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const userId = useCurrentUserId();

  return useMutation({
    mutationFn: (input: UpdateProfileInput) => updateProfile(input),
    onSuccess: (data) => {
      queryClient.setQueryData(profileQueryKey(userId), data);
    },
  });
}

function bumpAvatarVersion(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string | null,
): void {
  queryClient.setQueryData(avatarVersionQueryKey(userId), (version: number = 0) => version + 1);
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();
  const userId = useCurrentUserId();

  return useMutation({
    mutationFn: (file: File) => uploadAvatar(file),
    onSuccess: (data) => {
      queryClient.setQueryData(profileQueryKey(userId), data);
      bumpAvatarVersion(queryClient, userId);
    },
  });
}

export function useRemoveAvatar() {
  const queryClient = useQueryClient();
  const userId = useCurrentUserId();

  return useMutation({
    mutationFn: () => removeAvatar(),
    onSuccess: (data) => {
      queryClient.setQueryData(profileQueryKey(userId), data);
      bumpAvatarVersion(queryClient, userId);
    },
  });
}
