'use client';

import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect, useSyncExternalStore } from 'react';

import { refreshAccessToken } from '@/lib/auth/session';
import {
  clearTokens,
  getAccessToken,
  getAccessTokenClaims,
  isAccessTokenExpired,
  subscribeToAuthStorage,
} from '@/lib/auth/token-storage';

type AuthMode = 'auth' | 'admin';

type AuthState = 'anonymous' | 'forced-password-change' | 'authenticated';

function getRedirectPath(mode: AuthMode, pathname: string, authState: AuthState): string | null {
  if (mode === 'admin') {
    if (authState === 'anonymous') {
      return '/login';
    }

    if (authState === 'forced-password-change') {
      return '/change-password';
    }

    return null;
  }

  if (authState === 'anonymous') {
    return pathname === '/login' ? null : '/login';
  }

  if (authState === 'forced-password-change') {
    return pathname === '/change-password' ? null : '/change-password';
  }

  return '/admin/water/dashboard';
}

export function AuthGuard({ children, mode }: { children: ReactNode; mode: AuthMode }) {
  const router = useRouter();
  const pathname = usePathname();

  const accessToken = useSyncExternalStore(
    subscribeToAuthStorage,
    () => getAccessToken() ?? '',
    () => '',
  );

  const claims = accessToken ? getAccessTokenClaims(accessToken) : null;

  const malformedToken = Boolean(accessToken && !claims);

  const expiredToken = Boolean(accessToken && claims && isAccessTokenExpired(claims));

  const authState: AuthState =
    !accessToken || malformedToken || expiredToken
      ? 'anonymous'
      : claims?.mustChangePassword
        ? 'forced-password-change'
        : 'authenticated';

  const redirectPath = getRedirectPath(mode, pathname, authState);

  useEffect(() => {
    if (malformedToken) {
      clearTokens();

      router.replace('/login?reason=session-expired');

      return;
    }

    if (!expiredToken) {
      if (redirectPath) {
        router.replace(redirectPath);
      }

      return;
    }

    let cancelled = false;

    void refreshAccessToken().then((outcome) => {
      if (cancelled) {
        return;
      }

      if (outcome !== 'refreshed') {
        clearTokens();

        router.replace('/login?reason=session-expired');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [malformedToken, expiredToken, redirectPath, router]);

  if (malformedToken || expiredToken || redirectPath) {
    return null;
  }

  return <>{children}</>;
}
