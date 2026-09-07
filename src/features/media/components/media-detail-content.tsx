/* eslint-disable react-hooks/set-state-in-effect */

'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import {
  ArrowLeft,
  Download,
  File,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Replace,
  Save,
  Trash2,
  X,
  Upload,
  ImagePlus,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { cn } from '@/lib/utils';
import { formatBytes } from './media-card';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';
import { updateMedia, deleteMedia, replaceMediaFile } from '../api/media-api';
import { useMediaDetail } from '../hooks/use-media-detail';
import { mediaFileUrl, appendVersion } from '../lib/media-url';
import type { MediaDetail, MediaProjectCode, MediaUploadInput } from '../types';

const MEDIA_TYPE_ICONS: Record<string, typeof ImageIcon> = {
  IMAGE: ImageIcon,
  VIDEO: Film,
  DOCUMENT: FileText,
  OTHER: File,
};

const THUMB_GRADIENTS = [
  'from-[#CBEFF4] to-[#ECFBFC]',
  'from-[#DCEFF8] to-[#EEF8FD]',
  'from-[#DDF4EF] to-[#F4FCF9]',
  'from-[#E4EDF7] to-[#F8FBFE]',
];

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'application/pdf',
];

function scopeLabel(project: MediaProjectCode): string {
  if (project === 'WATER') return 'WATER';
  if (project === 'WASH') return 'WASH';
  return 'SHARED';
}

function scopeBadgeClass(project: MediaProjectCode): string {
  if (project === 'WATER') return 'bg-[#E5F8FB] text-[#007F95]';
  if (project === 'WASH') return 'bg-[#E5F8EB] text-[#1A7F4A]';
  return 'bg-[#E5E9F0] text-[#44546F]';
}

function fileExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  if (dot === -1 || dot === filename.length - 1) return 'FILE';
  return filename.slice(dot + 1).toUpperCase();
}

function formatDimensions(media: MediaDetail): string {
  if (media.width && media.height) return `${media.width} × ${media.height} px`;
  return '—';
}

function formatFileType(media: MediaDetail): string {
  const typeMap: Record<string, string> = {
    IMAGE: 'Image',
    VIDEO: 'Video',
    DOCUMENT: 'Document',
    OTHER: 'Other',
  };
  const ext = fileExtension(media.originalFilename).toLowerCase();
  return `${typeMap[media.mediaType] ?? media.mediaType} / ${ext.toUpperCase()}`;
}

function formatDate(dateString: string): string {
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
}

function mediaImageSrc(media: MediaDetail): string {
  const rawUrl = media.publicUrl?.trim();

  if (rawUrl) {
    if (/^https?:\/\//i.test(rawUrl)) {
      return appendVersion(rawUrl, media.updatedAt);
    }

    const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');

    const fileUrl = `${baseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
    return appendVersion(fileUrl, media.updatedAt);
  }

  return mediaFileUrl(media.id, media.updatedAt);
}

interface MediaDetailContentProps {
  slug: ProjectSlug;
  mediaId: string;
}

export function MediaDetailContent({ slug, mediaId }: MediaDetailContentProps) {
  const router = useRouter();

  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [hasImageError, setHasImageError] = useState(false);

  // Replace File state
  const [showReplaceDialog, setShowReplaceDialog] = useState(false);
  const [replaceFile, setReplaceFile] = useState<File | null>(null);
  const [replacePreviewUrl, setReplacePreviewUrl] = useState<string | null>(null);
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const [isReplacing, setIsReplacing] = useState(false);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);

  // Download state
  const [isDownloading, setIsDownloading] = useState(false);

  const { data: media, isLoading, isError, error, refetch } = useMediaDetail(mediaId);

  const queryClient = useQueryClient();

  // Form state - controlled inputs (only track current edited values)
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');

  // Derive original values from media (single source of truth)
  const originalAltText = media?.altText ?? '';
  const originalCaption = media?.caption ?? '';

  // Initialize form on first load - only runs once when media first becomes available
  const [initialized, setInitialized] = useState(false);
  useEffect(() => {
    if (media && !initialized) {
      setAltText(media.altText ?? '');
      setCaption(media.caption ?? '');
      setInitialized(true);
    }
  }, [media, initialized]);

  useEffect(() => {
    setHasImageError(false);
  }, [media?.id, media?.updatedAt]);

  const isImage = media?.mediaType === 'IMAGE';
  const Icon = MEDIA_TYPE_ICONS[media?.mediaType ?? 'OTHER'] ?? File;

  // Dirty state - derived from current form state vs media's current values
  const isDirty = altText !== originalAltText || caption !== originalCaption;

  const saveState = media
    ? `Metadata saved ${new Date(media.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : 'Not saved yet';

  // Reset form to media's current values (Cancel)
  const handleCancel = useCallback(() => {
    setAltText(originalAltText);
    setCaption(originalCaption);
    setSaveStatus('idle');
  }, [originalAltText, originalCaption]);

  // Save Changes
  async function handleSave() {
    if (!media || isSaving) return;

    const normalizedAltText = altText.trim() || null;
    const normalizedCaption = caption.trim() || null;

    setIsSaving(true);
    setSaveStatus('idle');

    try {
      await updateMedia(media.id, {
        altText: normalizedAltText,
        caption: normalizedCaption,
      });

      await refetch();
      setAltText(normalizedAltText ?? '');
      setCaption(normalizedCaption ?? '');
      setSaveStatus('saved');
      toast.success('Media metadata updated successfully.');
    } catch (err) {
      setSaveStatus('error');
      const message = err instanceof Error ? err.message : 'Failed to update media metadata.';
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }

  // Replace File - open dialog
  const handleReplaceClick = useCallback(() => {
    setReplaceFile(null);
    setReplacePreviewUrl(null);
    setReplaceError(null);
    setShowReplaceDialog(true);
  }, []);

  // Handle file selection for replace
  const handleReplaceFileSelected = useCallback(
    (selected: File | null) => {
      if (isReplacing) return;

      setReplaceError(null);

      if (!selected) return;

      if (!ALLOWED_MIME_TYPES.includes(selected.type)) {
        setReplaceError(
          'Unsupported file type. Allowed: JPG, JPEG, PNG, WEBP, GIF, MP4, WEBM and PDF.',
        );
        return;
      }

      if (selected.size > MAX_FILE_SIZE_BYTES) {
        setReplaceError('File size must not exceed 20 MB.');
        return;
      }

      setReplaceFile(selected);

      if (selected.type.startsWith('image/')) {
        setReplacePreviewUrl(URL.createObjectURL(selected));
      } else {
        setReplacePreviewUrl(null);
      }
    },
    [isReplacing],
  );

  // Clear replace file selection
  const handleClearReplaceFile = useCallback(() => {
    if (isReplacing) return;

    if (replacePreviewUrl) {
      URL.revokeObjectURL(replacePreviewUrl);
    }
    setReplaceFile(null);
    setReplacePreviewUrl(null);
    setReplaceError(null);
  }, [replacePreviewUrl, isReplacing]);

  // Submit replace file
  const handleReplaceSubmit = async () => {
    if (!media || !replaceFile || isReplacing) {
      setReplaceError('Please choose a file to upload.');
      return;
    }

    setReplaceError(null);
    setIsReplacing(true);

    try {
      const input: MediaUploadInput = {
        file: replaceFile,
        project: media.project,
      };

      // Use replaceMediaFile with the current media ID to update the existing record
      await replaceMediaFile(media.id, input);

      // Invalidate React Query caches
      await queryClient.invalidateQueries({ queryKey: ['media', 'detail', mediaId] });
      await queryClient.invalidateQueries({ queryKey: ['media', 'list'] });
      await queryClient.invalidateQueries({ queryKey: ['media', 'summary', media.project] });

      // Cleanup and close dialog
      handleReplaceSuccessCleanup();

      toast.success('Media file replaced successfully.');
    } catch (err) {
      let message = 'Failed to replace media file.';

      if (err instanceof Error) {
        if ('response' in err && err.response) {
          const axiosError = err as { response?: { data?: { message?: string | string[] } } };
          const data = axiosError.response?.data;
          if (typeof data?.message === 'string') {
            message = data.message;
          } else if (Array.isArray(data?.message)) {
            message = data.message[0] ?? message;
          }
        }
      }

      setReplaceError(message);
      toast.error(message);
    } finally {
      setIsReplacing(false);
    }
  };

  // Close replace dialog (caller handles cleanup)
  const handleCloseReplaceDialog = useCallback(() => {
    if (isReplacing) return;

    if (replacePreviewUrl) {
      URL.revokeObjectURL(replacePreviewUrl);
    }
    setReplaceFile(null);
    setReplacePreviewUrl(null);
    setReplaceError(null);
    setShowReplaceDialog(false);
  }, [isReplacing, replacePreviewUrl]);

  // Internal cleanup after successful replace
  const handleReplaceSuccessCleanup = useCallback(() => {
    if (replacePreviewUrl) {
      URL.revokeObjectURL(replacePreviewUrl);
    }
    setReplaceFile(null);
    setReplacePreviewUrl(null);
    setReplaceError(null);
    setShowReplaceDialog(false);
  }, [replacePreviewUrl]);

  // Download Original
  const handleDownload = async () => {
    if (!media || isDownloading) return;

    setIsDownloading(true);

    try {
      const url = mediaImageSrc(media);

      // Use authenticated axios request to download the file
      const response = await fetch(url, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to download media.');
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = media.originalFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      toast.success('Download started.');
    } catch {
      toast.error('Failed to download media.');
    } finally {
      setIsDownloading(false);
    }
  };

  async function handleDelete() {
    if (!media || isDeleting) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteMedia(media.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['media', 'detail', mediaId] }),
        queryClient.invalidateQueries({ queryKey: ['media', 'list'] }),
        queryClient.invalidateQueries({ queryKey: ['media', 'summary'] }),
      ]);
      toast.success('Media deleted successfully.');
      router.push(`/admin/${slug}/media`);
    } catch (err) {
      let message = 'Failed to delete media. Please try again.';

      if (err instanceof Error) {
        if ('response' in err && err.response) {
          const axiosError = err as { response?: { data?: { message?: string } } };
          const data = axiosError.response?.data;
          if (typeof data?.message === 'string') {
            message = data.message;
          } else if (Array.isArray(data?.message)) {
            message = data.message[0] ?? message;
          }
        }
      }

      setDeleteError(message);
      setShowDeleteConfirm(true);
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="text-saat-blue size-8 animate-spin" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-center">
        <div className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <File className="size-5" />
        </div>
        <h2 className="text-saat-ink text-lg font-semibold">Couldn&apos;t load media detail</h2>
        <p className="text-saat-muted text-sm">
          {error instanceof Error ? error.message : 'Unknown error'}
        </p>
        <Button variant="outline" onClick={() => void refetch()} disabled={isLoading}>
          <Loader2 className={cn('size-4', isLoading && 'animate-spin')} />
          Retry
        </Button>
      </div>
    );
  }

  if (!media) {
    return null;
  }

  const gradient = THUMB_GRADIENTS[0];
  const project = PROJECTS[slug];

  return (
    <div className="space-y-5">
      <div className="text-saat-muted flex items-center gap-2 text-[10px]">
        <Link href={`/admin/${slug}/media`} className="hover:underline">
          Media Library
        </Link>
        <span>›</span>
        <span className="font-semibold text-[#44546F]">{media.originalFilename}</span>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-saat-ink text-[27px] leading-tight font-semibold">Media Detail</h1>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold',
                scopeBadgeClass(project.code),
              )}
            >
              <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
              {project.label}
            </span>
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Review media information, accessibility metadata and CMS usage.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => router.push(`/admin/${slug}/media`)}
            className="h-9 gap-1.5 px-3"
          >
            <ArrowLeft className="size-3.5" />
            Back to Library
          </Button>
          <Button onClick={handleSave} disabled={isSaving || !isDirty} className="h-9 gap-1.5 px-3">
            <Save className="size-3.5" />
            {isSaving ? 'Saving…' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <section className="space-y-4">
          <Card className="border-saat-border shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <CardHeader className="border-saat-border border-b pb-4">
              <CardTitle className="text-saat-ink text-base font-semibold">Preview</CardTitle>
              <CardDescription className="text-saat-muted text-[10px]">
                Preview of the selected media asset.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <div
                className="relative flex min-h-[280px] items-center justify-center overflow-hidden rounded-[9px] bg-gradient-to-br"
                style={{ background: gradient }}
              >
                {isImage ? (
                  <>
                    {!hasImageError && (
                      <Image
                        src={mediaImageSrc(media)}
                        alt={media.altText ?? media.originalFilename}
                        width={media.width ?? 1200}
                        height={media.height ?? 800}
                        className="max-h-[400px] max-w-full object-contain"
                        onError={() => setHasImageError(true)}
                        loading="lazy"
                        decoding="async"
                        unoptimized
                      />
                    )}
                    {hasImageError && (
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#EEF4F7]">
                        <Icon className="size-20 text-[#6C8795]" strokeWidth={1.35} />
                      </span>
                    )}
                  </>
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <Icon className="size-20 text-[#6C8795]" strokeWidth={1.35} />
                  </span>
                )}
              </div>

              <div className="mt-3.5 text-center">
                <div className="text-saat-ink text-base font-bold">{media.originalFilename}</div>
                <div className="text-saat-muted mt-1 text-[10px]">
                  {formatFileType(media)} · {formatDimensions(media)} ·{' '}
                  {formatBytes(Number(media.fileSizeBytes))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-saat-border shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <CardHeader className="border-saat-border border-b pb-4">
              <CardTitle className="text-saat-ink text-base font-semibold">
                Media Metadata
              </CardTitle>
              <CardDescription className="text-saat-muted text-[10px]">
                Keep file information descriptive and accessible for public website usage.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-1.5">
                <Label htmlFor="media-alt-text" className="text-saat-ink text-[11px] font-bold">
                  Alt Text
                </Label>
                <Input
                  id="media-alt-text"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Describe the image meaningfully for screen readers and accessibility."
                  className="border-cad2de focus:ring-saat-blue text-saat-ink h-9 rounded-lg border bg-white px-3 text-sm outline-none focus:ring-2"
                  maxLength={500}
                  disabled={isSaving}
                />
                <p className="text-saat-muted text-[9px] leading-snug">
                  Describe the image meaningfully for screen readers and accessibility.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="media-caption" className="text-saat-ink text-[11px] font-bold">
                  Caption <span className="text-saat-muted font-normal">(optional)</span>
                </Label>
                <Textarea
                  id="media-caption"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Optional caption shown only where the CMS section supports it."
                  className="border-cad2de focus:ring-saat-blue text-saat-ink rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-2"
                  rows={3}
                  maxLength={2000}
                  disabled={isSaving}
                />
                <p className="text-saat-muted text-[9px] leading-snug">
                  Optional caption shown only where the CMS section supports it.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="media-file-name" className="text-saat-ink text-[11px] font-bold">
                  File Name
                </Label>
                <Input
                  id="media-file-name"
                  value={media.originalFilename}
                  readOnly
                  className="border-cad2de text-saat-muted h-9 rounded-lg border bg-[#F9FAFB] px-3 text-sm outline-none"
                />
              </div>
            </CardContent>
          </Card>

          <div className="border-saat-border flex items-center justify-between gap-3 rounded-[10px] border bg-white p-3.5">
            <div
              className={cn(
                'flex items-center gap-2',
                isDirty
                  ? 'text-[#16865C]'
                  : saveStatus === 'saved'
                    ? 'text-[#16865C]'
                    : 'text-saat-muted',
              )}
            >
              <span
                className={cn(
                  'size-[7px] rounded-full',
                  isDirty || saveStatus === 'saved' ? 'bg-[#23A36D]' : 'bg-[#23A36D]',
                )}
              />
              <span className="text-[10px]">
                {isDirty ? 'Unsaved changes' : saveStatus === 'saved' ? saveState : 'Saved'}
              </span>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleCancel}
                disabled={isSaving || !isDirty}
                className="h-9 px-3"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving || !isDirty}
                className="h-9 gap-1.5 px-3"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="size-3.5" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <Card className="border-saat-border shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <CardHeader className="border-saat-border border-b pb-3">
              <CardTitle className="text-saat-ink text-base font-semibold">
                File Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
              <div className="border-saat-border flex justify-between border-b py-2">
                <span className="text-saat-muted text-[10px]">Type</span>
                <strong className="text-saat-ink text-right text-[10px]">
                  {formatFileType(media)}
                </strong>
              </div>

              <div className="border-saat-border flex justify-between border-b py-2">
                <span className="text-saat-muted text-[10px]">Dimensions</span>
                <strong className="text-saat-ink text-right text-[10px]">
                  {formatDimensions(media)}
                </strong>
              </div>

              <div className="border-saat-border flex justify-between border-b py-2">
                <span className="text-saat-muted text-[10px]">File Size</span>
                <strong className="text-saat-ink text-right text-[10px]">
                  {formatBytes(Number(media.fileSizeBytes))}
                </strong>
              </div>

              <div className="border-saat-border flex justify-between border-b py-2">
                <span className="text-saat-muted text-[10px]">Workspace</span>
                <strong className="text-saat-ink text-right text-[10px]">
                  <Badge
                    variant="outline"
                    className={cn('h-5 px-2 text-[10px]', scopeBadgeClass(media.project))}
                  >
                    {scopeLabel(media.project)}
                  </Badge>
                </strong>
              </div>

              <div className="border-saat-border flex justify-between border-b py-2">
                <span className="text-saat-muted text-[10px]">Uploaded By</span>
                <strong className="text-saat-ink text-right text-[10px]">{media.uploadedBy}</strong>
              </div>

              <div className="flex justify-between py-2">
                <span className="text-saat-muted text-[10px]">Uploaded</span>
                <strong className="text-saat-ink text-right text-[10px]">
                  {formatDate(media.createdAt)}
                </strong>
              </div>
            </CardContent>
          </Card>

          <Card className="border-saat-border shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <CardHeader className="border-saat-border border-b pb-3">
              <CardTitle className="text-saat-ink text-base font-semibold">Used In</CardTitle>
              <CardDescription className="text-saat-muted text-[10px]">
                CMS sections currently referencing this media asset.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-3">
              {media.usage && media.usage.total > 0 ? (
                <div className="space-y-3">
                  {media.usage.cmsSections?.length ? (
                    <>
                      <p className="text-saat-ink text-[10px] font-semibold">CMS Sections</p>
                      {media.usage.cmsSections.map((usage) => (
                        <Link
                          key={usage.id}
                          href={`/admin/${slug}/cms/${usage.id}`}
                          className="border-saat-border flex items-center justify-between gap-2 border-b py-3 transition-colors last:border-0 hover:bg-slate-50"
                        >
                          <div className="min-w-0 flex-1">
                            <strong className="text-saat-ink block truncate text-[10px]">
                              {usage.sectionKey} — {usage.pageKey}
                            </strong>
                            <span className="text-saat-muted mt-1 block text-[9px]">
                              {usage.pageKey} page · {usage.sectionKey} section
                            </span>
                          </div>
                          <span
                            className={cn(
                              'mt-2 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#EAF8F1] px-2 py-1 text-[8px] font-bold text-[#16865C]',
                              scopeBadgeClass('WATER'),
                            )}
                          >
                            <span className="size-[6px] rounded-full bg-[#23A36D]" />
                            Published
                          </span>
                        </Link>
                      ))}
                    </>
                  ) : null}
                  {media.usage.siteSettings?.length ? (
                    <>
                      <p className="text-saat-ink mt-3 text-[10px] font-semibold">Site Settings</p>
                      {media.usage.siteSettings.map((setting) => (
                        <div
                          key={setting.id}
                          className="border-saat-border border-b py-3 last:border-0"
                        >
                          <strong className="text-saat-ink block truncate text-[10px]">
                            {setting.project} — Site Settings
                          </strong>
                          <span className="text-saat-muted mt-1 block text-[9px]">
                            Fields: {setting.fields.join(', ')}
                          </span>
                          <span
                            className={cn(
                              'mt-2 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#EAF8F1] px-2 py-1 text-[8px] font-bold text-[#16865C]',
                              scopeBadgeClass(setting.project as MediaProjectCode),
                            )}
                          >
                            <span className="size-[6px] rounded-full bg-[#23A36D]" />
                            Referenced
                          </span>
                        </div>
                      ))}
                    </>
                  ) : null}
                  {media.usage.seoSettings?.length ? (
                    <>
                      <p className="text-saat-ink mt-3 text-[10px] font-semibold">SEO Settings</p>
                      {media.usage.seoSettings.map((setting) => (
                        <div
                          key={setting.id}
                          className="border-saat-border border-b py-3 last:border-0"
                        >
                          <strong className="text-saat-ink block truncate text-[10px]">
                            {setting.pagePath} ({setting.language})
                          </strong>
                          <span className="text-saat-muted mt-1 block text-[9px]">
                            Open Graph Image
                          </span>
                          <span
                            className={cn(
                              'mt-2 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#EAF8F1] px-2 py-1 text-[8px] font-bold text-[#16865C]',
                              scopeBadgeClass(setting.project as MediaProjectCode),
                            )}
                          >
                            <span className="size-[6px] rounded-full bg-[#23A36D]" />
                            Referenced
                          </span>
                        </div>
                      ))}
                    </>
                  ) : null}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <File className="text-saat-muted mx-auto size-7" />
                  <p className="text-saat-ink mt-2 text-sm font-semibold">
                    Not used in any CMS sections, Site Settings, or SEO Settings
                  </p>
                  <p className="text-saat-muted mt-1 text-xs">
                    This media asset is not currently referenced by any content.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-saat-border shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <CardHeader className="border-saat-border border-b pb-3">
              <CardTitle className="text-saat-ink text-base font-semibold">Media Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-3">
              <Button
                variant="outline"
                className="h-9 w-full justify-start gap-2"
                onClick={handleReplaceClick}
                disabled={isReplacing}
              >
                <Replace className="size-3.5" />
                Replace File
              </Button>
              <Button
                variant="outline"
                className="h-9 w-full justify-start gap-2"
                onClick={handleDownload}
                disabled={isDownloading}
              >
                <Download className="size-3.5" />
                {isDownloading ? 'Downloading…' : 'Download Original'}
              </Button>
              <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                <Button
                  variant="destructive"
                  className="h-9 w-full justify-start gap-2"
                  disabled={isDeleting}
                  onClick={() => setShowDeleteConfirm(true)}
                >
                  <Trash2 className="size-3.5" />
                  Delete Media
                </Button>
                <DialogContent className="max-w-sm">
                  <DialogHeader>
                    <DialogTitle>Delete media?</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3 py-2">
                    <p className="text-saat-muted text-sm">
                      <span className="text-saat-ink font-medium">{media.originalFilename}</span>{' '}
                      will be permanently removed. This cannot be undone.
                    </p>
                    {deleteError && (
                      <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                        {deleteError}
                      </p>
                    )}
                    {media.usage && media.usage.total > 0 && (
                      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                        This media is used in {media.usage.total} location
                        {media.usage.total > 1 ? 's' : ''}. Deleting it may break content.
                      </p>
                    )}
                  </div>
                  <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end">
                    <Button
                      variant="outline"
                      onClick={() => setShowDeleteConfirm(false)}
                      disabled={isDeleting}
                      className="w-full sm:w-auto"
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="w-full sm:w-auto"
                    >
                      {isDeleting ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Deleting…
                        </>
                      ) : (
                        'Delete'
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <p className="text-saat-muted border-saat-border mt-2 border-t pt-2 text-[9px] leading-snug">
                For the final app, deletion should be blocked or clearly warned when an asset is
                still referenced by CMS content.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Replace File Dialog */}
      <Dialog open={showReplaceDialog} onOpenChange={handleCloseReplaceDialog}>
        <DialogContent className="max-w-md overflow-hidden">
          <DialogHeader className="pr-10">
            <DialogTitle>Replace File</DialogTitle>
            <Button
              variant="ghost"
              size="icon-sm"
              className="absolute top-2 right-2"
              onClick={handleCloseReplaceDialog}
              disabled={isReplacing}
            >
              <X className="size-4" />
            </Button>
          </DialogHeader>

          <div className="space-y-4 px-5 py-4">
            <input
              ref={replaceFileInputRef}
              type="file"
              className="hidden"
              accept={ALLOWED_MIME_TYPES.join(',')}
              disabled={isReplacing}
              onChange={(event) => handleReplaceFileSelected(event.target.files?.[0] ?? null)}
            />

            {!replaceFile ? (
              <button
                type="button"
                onClick={() => replaceFileInputRef.current?.click()}
                className="border-saat-border hover:bg-saat-bg flex w-full flex-col items-center gap-2 rounded-xl border border-dashed bg-[#FBFCFE] px-4 py-8 text-center transition-colors"
              >
                <span className="text-saat-blue grid size-10 place-items-center rounded-lg bg-[#EAF2FF]">
                  <Upload className="size-5" />
                </span>
                <span className="text-saat-ink text-sm font-semibold">Choose a file to upload</span>
                <span className="text-saat-muted text-xs">
                  JPG, PNG, WEBP, GIF, MP4, WEBM or PDF · up to 20 MB
                </span>
              </button>
            ) : (
              <div className="border-saat-border flex min-w-0 items-center gap-3 rounded-xl border bg-[#FBFCFE] p-3">
                <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100">
                  {replacePreviewUrl ? (
                    <Image
                      src={replacePreviewUrl}
                      alt={replaceFile.name}
                      width={56}
                      height={56}
                      className="size-14 object-cover"
                      unoptimized
                    />
                  ) : (
                    <ImagePlus className="text-saat-muted size-6" />
                  )}
                </span>
                <span className="min-w-0 flex-1 overflow-hidden">
                  <span className="text-saat-ink block text-sm leading-5 font-semibold break-all">
                    {replaceFile.name}
                  </span>
                  <span className="text-saat-muted mt-1 block text-xs">
                    {formatBytes(replaceFile.size)}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remove file"
                  onClick={handleClearReplaceFile}
                  disabled={isReplacing}
                  className="shrink-0"
                >
                  <X className="size-4" />
                </Button>
              </div>
            )}

            {replaceError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {replaceError}
              </p>
            )}
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={handleCloseReplaceDialog}
              disabled={isReplacing}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              onClick={handleReplaceSubmit}
              disabled={isReplacing || !replaceFile}
              className="w-full sm:w-auto"
            >
              {isReplacing ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Replacing…
                </>
              ) : (
                <>
                  <Upload className="size-4" />
                  Replace File
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="border-saat-border flex items-center gap-3 rounded-[9px] border bg-[#FAFBFC] p-3">
        <span className="text-saat-ink text-[10px] font-semibold">Prototype flow:</span>
        <span className="text-saat-muted flex-1 text-[10px]">
          Back to Library → Media Library · Save Changes → stay on Media Detail with success state ·
          View CMS Section → Edit CMS Section · Replace File → file picker/upload flow · Delete
          Media → confirmation modal, with warning when the asset is still in use.
        </span>
      </div>
    </div>
  );
}
