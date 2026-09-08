'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, ImageOff, Loader2, Search, UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { fetchMediaList, uploadMedia } from '@/features/media/api/media-api';
import { formatBytes } from '@/features/media/components/media-card';
import { mediaFileUrl } from '@/features/media/lib/media-url';
import type { MediaAsset, MediaProjectCode } from '@/features/media/types';

const PAGE_SIZE = 8;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const PROJECT_LABELS: Record<MediaProjectCode, string> = {
  WATER: 'SAAT Water',
  WASH: 'SAAT Wash',
  GENERAL: 'Shared / General',
};

function projectFilterOptions(
  defaultProject: MediaProjectCode,
): Array<{ value: MediaProjectCode; label: string }> {
  return [
    { value: defaultProject, label: `${PROJECT_LABELS[defaultProject]} (this workspace)` },
    { value: 'GENERAL', label: PROJECT_LABELS.GENERAL },
  ];
}

function mediaThumbSrc(media: MediaAsset): string {
  const rawUrl = media.publicUrl?.trim();

  if (!rawUrl) return mediaFileUrl(media.id, media.updatedAt);

  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;

  const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');

  return `${baseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

function usePickerMediaList(
  enabled: boolean,
  params: { project?: MediaProjectCode; search?: string; page: number },
) {
  return useQuery({
    queryKey: ['site-settings', 'media-picker', params],
    queryFn: () =>
      fetchMediaList({
        project: params.project,
        mediaType: 'IMAGE',
        search: params.search,
        page: params.page,
        limit: PAGE_SIZE,
      }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function MediaPickerDialog({
  open,
  title,
  defaultProject,
  onClose,
  onSelect,
}: {
  open: boolean;
  title: string;
  defaultProject: MediaProjectCode;
  onClose: () => void;
  onSelect: (media: MediaAsset) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadRequestIdRef = useRef(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState<MediaProjectCode>(defaultProject);
  const [page, setPage] = useState(1);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function clearSelectedFile() {
    if (uploadPreview) URL.revokeObjectURL(uploadPreview);
    setUploadFile(null);
    setUploadPreview(null);
  }

  function resetDialogState() {
    setSearch('');
    setDebouncedSearch('');
    setProjectFilter(defaultProject);
    setPage(1);
    setUploadError(null);
    setIsUploading(false);

    uploadRequestIdRef.current += 1;
    clearSelectedFile();
  }

  function handleClose() {
    if (isUploading) return;

    resetDialogState();
    onClose();
  }

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const { data, isLoading, isError } = usePickerMediaList(open, {
    project: projectFilter,
    search: debouncedSearch || undefined,
    page,
  });

  const items = data?.data ?? [];
  const meta = data?.meta;

  function selectMedia(media: MediaAsset) {
    if (isUploading) return;

    if (media.project !== defaultProject && media.project !== 'GENERAL') return;

    onSelect(media);
    handleClose();
  }

  function handleFileSelected(selected: File | null) {
    setUploadError(null);

    if (!selected) return;

    if (!ALLOWED_MIME_TYPES.includes(selected.type)) {
      setUploadError('Unsupported file type. Allowed: JPG, PNG, WEBP or GIF.');
      clearSelectedFile();
      return;
    }

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setUploadError('File size must not exceed 5 MB.');
      clearSelectedFile();
      return;
    }

    if (uploadPreview) URL.revokeObjectURL(uploadPreview);

    setUploadFile(selected);
    setUploadPreview(URL.createObjectURL(selected));
  }

  async function handleUploadAndSelect() {
    if (!uploadFile || isUploading) return;

    const requestId = uploadRequestIdRef.current + 1;
    uploadRequestIdRef.current = requestId;

    setIsUploading(true);
    setUploadError(null);

    try {
      const media = await uploadMedia({ file: uploadFile, project: defaultProject });

      if (requestId !== uploadRequestIdRef.current) return;

      onSelect(media);
      resetDialogState();
      onClose();
    } catch (error) {
      if (requestId !== uploadRequestIdRef.current) return;

      let message = 'Upload failed. Please check the file and try again.';

      if (axios.isAxiosError(error)) {
        const data = error.response?.data as { message?: string | string[] } | undefined;

        if (typeof data?.message === 'string') message = data.message;
        else if (Array.isArray(data?.message)) message = data.message[0] ?? message;
      }

      setUploadError(message);
      setIsUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && handleClose()}>
      <DialogContent
        className="max-w-lg overflow-hidden sm:max-w-lg"
        showCloseButton={!isUploading}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {isUploading && (
            <p className="text-saat-muted text-xs">
              Uploading… this dialog can&apos;t be closed yet.
            </p>
          )}
        </DialogHeader>

        <Tabs defaultValue="browse">
          <TabsList className="w-full">
            <TabsTrigger value="browse">Browse Media Library</TabsTrigger>
            <TabsTrigger value="upload">Upload New</TabsTrigger>
          </TabsList>

          <TabsContent value="browse" className="mt-3 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[160px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8995A6]" />
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search images..."
                  className="border-saat-border h-8 w-full rounded-md border bg-white pr-2.5 pl-7 text-xs text-[#44546F] outline-none focus:ring-2 focus:ring-[#0052CC]/40"
                />
              </div>

              <select
                value={projectFilter}
                onChange={(event) => {
                  setProjectFilter(event.target.value as MediaProjectCode);
                  setPage(1);
                }}
                className="border-saat-border h-8 rounded-md border bg-white px-2 text-xs text-[#44546F] outline-none focus:ring-2 focus:ring-[#0052CC]/40"
              >
                {projectFilterOptions(defaultProject).map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    key={index}
                    className="aspect-square animate-pulse rounded-lg bg-slate-100"
                  />
                ))}
              </div>
            ) : isError ? (
              <p className="py-8 text-center text-xs text-red-600">
                Couldn&apos;t load media. Please try again.
              </p>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <ImageOff className="text-saat-muted size-6" />
                <p className="text-saat-muted text-xs">No images found.</p>
              </div>
            ) : (
              <div className="grid max-h-[280px] grid-cols-4 gap-2 overflow-y-auto">
                {items.map((media) => (
                  <button
                    key={media.id}
                    type="button"
                    onClick={() => selectMedia(media)}
                    title={media.originalFilename}
                    className="border-saat-border group relative aspect-square overflow-hidden rounded-lg border bg-[#EEF4F7] transition-shadow hover:shadow-[0_0_0_2px_#0052CC]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- dynamic, arbitrary-host media URL with unknown dimensions; not a fit for next/image's static remote-pattern allowlist. */}
                    <img
                      src={mediaThumbSrc(media)}
                      alt={media.altText ?? media.originalFilename}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {meta && meta.totalPages > 1 && (
              <div className="text-saat-muted flex items-center justify-between text-[10px]">
                <span>
                  Page {meta.page} of {meta.totalPages}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label="Previous page"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    className="border-saat-border grid size-6 place-items-center rounded-md border bg-white disabled:opacity-40"
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next page"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((value) => Math.min(meta.totalPages, value + 1))}
                    className="border-saat-border grid size-6 place-items-center rounded-md border bg-white disabled:opacity-40"
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="upload" className="mt-3 space-y-3">
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              accept={ALLOWED_MIME_TYPES.join(',')}
              onChange={(event) => handleFileSelected(event.target.files?.[0] ?? null)}
            />

            {!uploadFile ? (
              <button
                type="button"
                disabled={isUploading}
                onClick={() => inputRef.current?.click()}
                className="border-saat-border hover:bg-saat-bg flex w-full flex-col items-center gap-2 rounded-xl border border-dashed bg-[#FBFCFE] px-4 py-8 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="text-saat-blue grid size-9 place-items-center rounded-lg bg-[#EAF2FF]">
                  <UploadCloud className="size-4" />
                </span>
                <span className="text-saat-ink text-sm font-semibold">Choose an image</span>
                <span className="text-saat-muted text-xs">JPG, PNG, WEBP or GIF · up to 5 MB</span>
              </button>
            ) : (
              <div className="border-saat-border flex items-center gap-3 rounded-xl border bg-[#FBFCFE] p-3">
                {uploadPreview && (
                  // eslint-disable-next-line @next/next/no-img-element -- blob preview URL is local and ephemeral; next/image cannot optimize it.
                  <img
                    src={uploadPreview}
                    alt={uploadFile.name}
                    className="size-14 shrink-0 rounded-lg object-cover"
                  />
                )}
                <span className="min-w-0 flex-1">
                  <span className="text-saat-ink block truncate text-sm font-semibold">
                    {uploadFile.name}
                  </span>
                  <span className="text-saat-muted mt-1 block text-xs">
                    {formatBytes(uploadFile.size)}
                  </span>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isUploading}
                  onClick={() => inputRef.current?.click()}
                >
                  Change
                </Button>
              </div>
            )}

            {uploadError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {uploadError}
              </p>
            )}

            <div className="flex justify-end">
              <Button onClick={handleUploadAndSelect} disabled={!uploadFile || isUploading}>
                {isUploading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Uploading…
                  </>
                ) : (
                  <>
                    <UploadCloud className="size-4" />
                    Upload &amp; Use
                  </>
                )}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
