const ACCESS_TOKEN_KEY = 'saat_access_token';
const REFRESH_TOKEN_KEY = 'saat_refresh_token';
const AUTH_STORAGE_EVENT = 'saat-auth-storage-change';

export type AccessTokenClaims = {
  sub: string;
  email: string;
  role: string;
  mustChangePassword: boolean;
  exp: number;
};

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function notifyAuthStorageChanged(): void {
  if (!isBrowser()) return;

  window.dispatchEvent(new Event(AUTH_STORAGE_EVENT));
}

export function getAccessToken(): string | null {
  if (!isBrowser()) return null;

  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (!isBrowser()) return null;

  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getAccessTokenClaims(accessToken: string): AccessTokenClaims | null {
  if (!isBrowser()) return null;

  try {
    const [, encodedPayload] = accessToken.split('.');

    if (!encodedPayload) return null;

    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');

    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');

    const decoded = JSON.parse(window.atob(padded)) as Partial<AccessTokenClaims>;

    if (
      typeof decoded.sub !== 'string' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.role !== 'string' ||
      typeof decoded.mustChangePassword !== 'boolean' ||
      typeof decoded.exp !== 'number'
    ) {
      return null;
    }

    return decoded as AccessTokenClaims;
  } catch {
    return null;
  }
}

export function isAccessTokenExpired(claims: AccessTokenClaims): boolean {
  return claims.exp * 1000 <= Date.now();
}

export function saveTokens(accessToken: string, refreshToken: string): void {
  if (!isBrowser()) return;

  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);

  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);

  notifyAuthStorageChanged();
}

export function clearTokens(): void {
  if (!isBrowser()) return;

  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);

  notifyAuthStorageChanged();
}

export function subscribeToAuthStorage(callback: () => void): () => void {
  if (!isBrowser()) {
    return () => undefined;
  }

  window.addEventListener('storage', callback);
  window.addEventListener(AUTH_STORAGE_EVENT, callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(AUTH_STORAGE_EVENT, callback);
  };
}
