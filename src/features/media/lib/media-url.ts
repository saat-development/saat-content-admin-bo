const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export function appendVersion(url: string, version?: string): string {
  if (!version) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${encodeURIComponent(version)}`;
}

export function mediaFileUrl(id: string, version?: string): string {
  const base = `${API_URL.replace(/\/$/, '')}/public/media/${id}/file`;
  return appendVersion(base, version);
}

export function mediaFileThumbnailUrl(id: string, width = 750, version?: string): string {
  const base = `${API_URL.replace(/\/$/, '')}/public/media/${id}/thumbnail?w=${width}`;
  return appendVersion(base, version);
}
