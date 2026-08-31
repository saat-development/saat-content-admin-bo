const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export function mediaFileUrl(id: string): string {
  return `${API_URL.replace(/\/$/, '')}/public/media/${id}/file`;
}

export function mediaFileThumbnailUrl(id: string, width = 750): string {
  return `${API_URL.replace(/\/$/, '')}/public/media/${id}/thumbnail?w=${width}`;
}
