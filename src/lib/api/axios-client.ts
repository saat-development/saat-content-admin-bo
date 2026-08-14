import axios from 'axios';

import { endSession, refreshAccessToken } from '@/lib/auth/session';
import {
  getAccessToken,
  getAccessTokenClaims,
  isAccessTokenExpired,
} from '@/lib/auth/token-storage';

type ApiErrorBody = {
  code?: string;
  message?: string;
};

const baseURL = process.env.NEXT_PUBLIC_API_URL;

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let passwordStateSyncPromise: Promise<void> | null = null;

async function synchronizePasswordChangeState(): Promise<void> {
  if (passwordStateSyncPromise) {
    return passwordStateSyncPromise;
  }

  passwordStateSyncPromise = (async () => {
    const outcome = await refreshAccessToken();

    if (outcome !== 'refreshed') {
      endSession('session-expired');

      return;
    }

    const accessToken = getAccessToken();

    if (!accessToken) {
      return;
    }

    const claims = getAccessTokenClaims(accessToken);

    if (!claims || isAccessTokenExpired(claims)) {
      endSession('session-expired');

      return;
    }

    if (!claims.mustChangePassword) {
      endSession('session-state-changed');

      return;
    }

    if (typeof window !== 'undefined') {
      window.location.replace('/change-password');
    }
  })().finally(() => {
    passwordStateSyncPromise = null;
  });

  return passwordStateSyncPromise;
}

const retriedRequests = new WeakSet<object>();

api.interceptors.request.use(async (config) => {
  const accessToken = getAccessToken();

  if (!accessToken) {
    return config;
  }

  const claims = getAccessTokenClaims(accessToken);

  if (!claims) {
    endSession('session-expired');

    return Promise.reject(new axios.CanceledError('Session expired'));
  }

  if (isAccessTokenExpired(claims)) {
    const outcome = await refreshAccessToken();

    if (outcome !== 'refreshed') {
      endSession('session-expired');

      return Promise.reject(new axios.CanceledError('Session expired'));
    }

    const renewedToken = getAccessToken();

    if (!renewedToken) {
      return Promise.reject(new axios.CanceledError('Session expired'));
    }

    config.headers.Authorization = `Bearer ${renewedToken}`;

    return config;
  }

  config.headers.Authorization = `Bearer ${accessToken}`;

  return config;
});

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    if (!axios.isAxiosError<ApiErrorBody>(error)) {
      return Promise.reject(error);
    }

    const status = error.response?.status;

    const code = error.response?.data?.code;

    const requestUrl = error.config?.url ?? '';

    if (status === 403 && code === 'PASSWORD_CHANGE_REQUIRED') {
      if (typeof window !== 'undefined') {
        await synchronizePasswordChangeState();
      }

      return Promise.reject(error);
    }

    const isLoginRequest = requestUrl.includes('/auth/login');

    if (status === 401 && !isLoginRequest) {
      if (error.config && !retriedRequests.has(error.config)) {
        const outcome = await refreshAccessToken();

        if (outcome === 'refreshed') {
          retriedRequests.add(error.config);

          return api(error.config);
        }
      }

      endSession('session-expired');
    }

    return Promise.reject(error);
  },
);
