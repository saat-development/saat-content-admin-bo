'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, UploadCloud, X } from 'lucide-react';
import Image from 'next/image';
import axios from 'axios';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog';

import { uploadMedia } from '../api/media-api';
import { formatBytes } from './media-card';
import type { MediaProjectCode } from '../types';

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

const PROJECT_OPTIONS: Array<{ value: MediaProjectCode; label: string }> = [
  { value: 'WATER', label: 'SAAT Water' },
  { value: 'WASH', label: 'SAAT Wash' },
  { value: 'GENERAL', label: 'Shared Media' },
];

export function UploadMediaDialog({
  open,
  defaultProject,
  onClose,
  onUploaded,
}: {
  open: boolean;
  defaultProject: MediaProjectCode;
  onClose: () => void;
  onUploaded: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const requestIdRef = useRef(0);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [project, setProject] = useState<MediaProjectCode>(defaultProject);
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function resetForm() {
    if (inputRef.current) {
      inputRef.current.value = '';
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setFile(null);
    setPreviewUrl(null);
    setProject(defaultProject);
    setAltText('');
    setCaption('');
    setError(null);
    setIsSubmitting(false);
  }

  function closeDialog() {
    if (isSubmitting) {
      return;
    }

    resetForm();
    onClose();
  }

  if (!open) return null;

  function handleFileSelected(selected: File | null) {
    if (isSubmitting) {
      return;
    }

    setError(null);

    if (!selected) return;

    if (!ALLOWED_MIME_TYPES.includes(selected.type)) {
      setError('Unsupported file type. Allowed: JPG, JPEG, PNG, WEBP, GIF, MP4, WEBM and PDF.');

      return;
    }

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setError('File size must not exceed 20 MB.');

      return;
    }

    setFile(selected);

    if (selected.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl(null);
    }
  }

  function clearFile() {
    if (isSubmitting) {
      return;
    }

    setFile(null);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  }

  async function handleSubmit() {
    if (!file || isSubmitting) {
      setError('Please choose a file to upload.');

      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setError(null);
    setIsSubmitting(true);

    try {
      await uploadMedia({
        file,
        project,
        altText: altText.trim() || undefined,
        caption: caption.trim() || undefined,
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      resetForm();
      onUploaded();
      onClose();
      toast.success('Media uploaded successfully.');
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      let message = 'Upload failed. Please check the file and try again.';

      if (axios.isAxiosError(error)) {
        const data = error.response?.data as
          { message?: string | string[]; code?: string } | undefined;

        if (typeof data?.message === 'string') {
          message = data.message;
        } else if (Array.isArray(data?.message)) {
          message = data.message[0] ?? message;
        } else if (error.code === 'ERR_NETWORK') {
          message = 'Cannot reach the API. Is the backend running?';
        }
      }

      setError(message);
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          closeDialog();
        }
      }}
    >
      <DialogContent className="max-w-md overflow-hidden">
        <DialogHeader className="pr-10">
          <DialogTitle>Upload Media</DialogTitle>
          <DialogClose aria-label="Close" onClick={closeDialog} disabled={isSubmitting}>
            <X className="size-4" />
          </DialogClose>
        </DialogHeader>

        <div className="space-y-4 px-5 py-4">
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            accept={ALLOWED_MIME_TYPES.join(',')}
            disabled={isSubmitting}
            data-testid="upload-input"
            onChange={(event) => handleFileSelected(event.target.files?.[0] ?? null)}
          />

          {!file ? (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="border-saat-border hover:bg-saat-bg flex w-full flex-col items-center gap-2 rounded-xl border border-dashed bg-[#FBFCFE] px-4 py-8 text-center transition-colors"
            >
              <span className="text-saat-blue grid size-10 place-items-center rounded-lg bg-[#EAF2FF]">
                <UploadCloud className="size-5" />
              </span>
              <span className="text-saat-ink text-sm font-semibold">Choose a file to upload</span>
              <span className="text-saat-muted text-xs">
                JPG, PNG, WEBP, GIF, MP4, WEBM or PDF · up to 20 MB
              </span>
            </button>
          ) : (
            <div className="border-saat-border flex min-w-0 items-center gap-3 rounded-xl border bg-[#FBFCFE] p-3">
              <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100">
                {previewUrl ? (
                  <Image
                    src={previewUrl}
                    alt={file.name}
                    width={56}
                    height={56}
                    className="size-14 object-cover"
                  />
                ) : (
                  <ImagePlus className="text-saat-muted size-6" />
                )}
              </span>
              <span className="min-w-0 flex-1 overflow-hidden">
                <span className="text-saat-ink block text-sm leading-5 font-semibold break-all">
                  {file.name}
                </span>
                <span className="text-saat-muted mt-1 block text-xs">{formatBytes(file.size)}</span>
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Remove file"
                onClick={clearFile}
                disabled={isSubmitting}
                className="shrink-0"
              >
                <X className="size-4" />
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-saat-muted mb-1 block text-xs font-semibold">Project</span>
              <select
                value={project}
                onChange={(event) => setProject(event.target.value as MediaProjectCode)}
                className="border-saat-border focus:ring-saat-blue h-[38px] w-full rounded-lg border bg-white px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
              >
                {PROJECT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-saat-muted mb-1 block text-xs font-semibold">
                Alt text <span className="font-normal">(optional)</span>
              </span>
              <input
                value={altText}
                maxLength={500}
                onChange={(event) => setAltText(event.target.value)}
                placeholder="Describe the media"
                className="border-saat-border focus:ring-saat-blue h-[38px] w-full rounded-lg border px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-saat-muted mb-1 block text-xs font-semibold">
              Caption <span className="font-normal">(optional)</span>
            </span>
            <textarea
              value={caption}
              maxLength={2000}
              rows={2}
              onChange={(event) => setCaption(event.target.value)}
              placeholder="Add a caption for this media"
              className="border-saat-border focus:ring-saat-blue w-full rounded-lg border px-2.5 py-2 text-xs text-[#44546F] outline-none focus:ring-2"
            />
          </label>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={closeDialog}
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !file}
            className="w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Uploading…
              </>
            ) : (
              <>
                <UploadCloud className="size-4" />
                Upload Media
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
