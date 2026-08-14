import axios from 'axios';

import {
  clearTokens,
  getAccessTokenClaims,
  getRefreshToken,
  isAccessTokenExpired,
  saveTokens,
} from './token-storage';

type RefreshResponse = {
  accessToken: string;
  refreshToken: string;
};

export type RefreshOutcome = 'refreshed' | 'no-session' | 'failed';

export type SessionExpiryReason = 'session-expired' | 'session-state-changed';

let singleFlightRefreshPromise: Promise<RefreshOutcome> | null = null;

const refreshClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function refreshAccessToken(): Promise<RefreshOutcome> {
  if (singleFlightRefreshPromise) {
    return singleFlightRefreshPromise;
  }

  singleFlightRefreshPromise = (async () => {
    const refreshToken = getRefreshToken();

    if (!refreshToken) {
      return 'no-session';
    }

    try {
      const response = await refreshClient.post<RefreshResponse>('/auth/refresh', {
        refreshToken,
      });

      const { accessToken, refreshToken: rotatedRefreshToken } = response.data;

      const claims = getAccessTokenClaims(accessToken);

      if (!claims || isAccessTokenExpired(claims)) {
        return 'failed';
      }

      saveTokens(accessToken, rotatedRefreshToken);

      return 'refreshed';
    } catch {
      return 'failed';
    }
  })().finally(() => {
    singleFlightRefreshPromise = null;
  });

  return singleFlightRefreshPromise;
}

export function endSession(reason: SessionExpiryReason): void {
  clearTokens();

  if (typeof window !== 'undefined') {
    window.location.replace(`/login?reason=${reason}`);
  }
}
