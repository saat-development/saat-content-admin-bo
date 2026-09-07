'use client';

import { useState } from 'react';
import { File, FileText, Film, Image as ImageIcon, MoreVertical } from 'lucide-react';
import Image from 'next/image';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Link from 'next/link';

import type { MediaAsset } from '../types';
import { mediaFileUrl, appendVersion } from '../lib/media-url';

function mediaImageSrc(media: MediaAsset): string {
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

const THUMB_GRADIENTS = [
  'from-[#CBEFF4] to-[#ECFBFC]',
  'from-[#DCEFF8] to-[#EEF8FD]',
  'from-[#DDF4EF] to-[#F4FCF9]',
  'from-[#E4EDF7] to-[#F8FBFE]',
];

const MEDIA_TYPE_ICONS: Record<string, typeof ImageIcon> = {
  IMAGE: ImageIcon,
  VIDEO: Film,
  DOCUMENT: FileText,
  OTHER: File,
};

function fileExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');

  if (dot === -1 || dot === filename.length - 1) {
    return 'FILE';
  }

  return filename.slice(dot + 1).toUpperCase();
}

function scopeLabel(project: MediaAsset['project']): string {
  if (project === 'WATER') return 'WATER';
  if (project === 'WASH') return 'WASH';

  return 'SHARED';
}

export function MediaCard({
  media,
  index,
  href,
  onDelete,
  disabled = false,
}: {
  media: MediaAsset;
  index: number;
  href: string;
  onDelete: (media: MediaAsset) => void;
  disabled?: boolean;
}) {
  const extension = fileExtension(media.originalFilename);
  const gradient = THUMB_GRADIENTS[index % THUMB_GRADIENTS.length];
  const Icon = MEDIA_TYPE_ICONS[media.mediaType] ?? File;
  const isImage = media.mediaType === 'IMAGE';
  const [hasImageError, setHasImageError] = useState(false);

  return (
    <article className="border-saat-border overflow-hidden rounded-[11px] border bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      <Link
        href={href}
        aria-label={`Open ${media.originalFilename}`}
        className="relative block h-[145px] w-full overflow-hidden bg-[#EEF4F7] transition-shadow hover:shadow-[0_2px_8px_rgba(16,24,40,0.08)]"
      >
        {isImage ? (
          <>
            {!hasImageError && (
              <Image
                src={mediaImageSrc(media)}
                alt={media.altText ?? media.originalFilename}
                fill
                loading="lazy"
                decoding="async"
                unoptimized
                className="h-full w-full object-cover"
                onError={() => setHasImageError(true)}
              />
            )}
          </>
        ) : (
          <span
            className={cn(
              'absolute inset-0 flex items-center justify-center bg-gradient-to-br',
              gradient,
            )}
          >
            <Icon className="size-13 text-[#6C8795]" strokeWidth={1.4} />
          </span>
        )}

        {isImage && (
          <span
            data-testid="media-broken-fallback"
            className={cn(
              'pointer-events-none absolute inset-0 hidden items-center justify-center bg-[#EEF4F7]',
              hasImageError && 'flex',
            )}
          >
            <Icon className="size-13 text-[#6C8795]" strokeWidth={1.4} />
          </span>
        )}

        <span className="absolute top-2.5 left-2.5 rounded-[5px] bg-white/90 px-1.5 py-1 text-[8px] font-extrabold text-[#58667B] shadow-[0_1px_4px_rgba(16,24,40,0.06)]">
          {extension}
        </span>

        <span className="absolute top-2.5 right-2.5 rounded-full bg-[#E5F8FB] px-1.5 py-1 text-[8px] font-extrabold text-[#007F95]">
          {scopeLabel(media.project)}
        </span>
      </Link>

      <div className="px-3 py-2.5">
        <Link
          href={href}
          className="block truncate text-[10px] font-semibold text-[#344054] hover:underline"
        >
          {media.originalFilename}
        </Link>

        <div className="text-saat-muted mt-1.5 flex items-center justify-between gap-2 text-[8px]">
          <span>
            {media.width && media.height
              ? `${media.width} × ${media.height}`
              : media.mediaType === 'IMAGE'
                ? 'Unknown size'
                : '—'}
          </span>
          <span>{formatBytes(Number(media.fileSizeBytes))}</span>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#EDF0F4] pt-2.5 text-[8px] text-[#667085]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2F4F7] px-1.5 py-1 font-bold">
            <span className="size-1.5 rounded-full bg-[#23A36D]" />
            {media.usageCount > 0
              ? `Used in ${media.usageCount} section${media.usageCount === 1 ? '' : 's'}`
              : 'Unused'}
          </span>

          <span className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              className={cn('text-[#7C8798]', disabled && 'cursor-not-allowed opacity-50')}
              aria-label="Media options"
              disabled={disabled}
              onClick={() => {
                if (!disabled) {
                  onDelete(media);
                }
              }}
            >
              <MoreVertical className="size-3" />
            </Button>
          </span>
        </div>
      </div>
    </article>
  );
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);

  return `${value.toFixed(exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}
