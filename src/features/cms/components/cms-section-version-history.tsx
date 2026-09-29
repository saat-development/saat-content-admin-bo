'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, History, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';

import {
  useCmsSectionVersion,
  useCmsSectionVersionDelete,
  useCmsSectionVersionRollback,
  useCmsSectionVersions,
} from '../hooks/use-cms-section-versions';
import type {
  CmsSectionSnapshotTranslation,
  CmsSectionVersionListItem,
  LanguageCode,
} from '../types';
import { SectionTypePreview } from './cms-preview-content';

function formatAbsoluteDate(iso: string): string {
  const date = new Date(iso);
  return `${date.toLocaleDateString()} at ${date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

/** Coarse "time ago" label — no date library dependency for this one call site. */
function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMinutes = Math.round(diffMs / 60_000);

  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;

  const diffMonths = Math.round(diffDays / 30);
  return `${diffMonths}mo ago`;
}

export function CmsSectionVersionHistory({
  slug,
  sectionId,
  sectionKey,
  open,
  onOpenChange,
  onRolledBack,
}: {
  slug: ProjectSlug;
  sectionId: string;
  sectionKey: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRolledBack: () => void;
}) {
  const project = PROJECTS[slug];
  const [page, setPage] = useState(1);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [previewLanguage, setPreviewLanguage] = useState<LanguageCode>('EN');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [isRollingBack, setIsRollingBack] = useState(false);
  const [versionPendingDelete, setVersionPendingDelete] =
    useState<CmsSectionVersionListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const previewViewportRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(1);
  const [previewHeight, setPreviewHeight] = useState<number | null>(null);

  const versionsQuery = useCmsSectionVersions(sectionId, page, open);
  const versionQuery = useCmsSectionVersion(sectionId, open ? selectedVersionId : null);
  const { rollback } = useCmsSectionVersionRollback(sectionId);
  const { remove } = useCmsSectionVersionDelete(sectionId);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setSelectedVersionId(null);
      setPage(1);
      setConfirmOpen(false);
      setReason('');
      setVersionPendingDelete(null);
    }
    onOpenChange(next);
  }

  const versions = versionsQuery.data?.data ?? [];
  const meta = versionsQuery.data?.meta;
  const selectedVersion = versionQuery.data;

  const translations = selectedVersion?.snapshot.translations ?? [];
  const selectedTranslation: CmsSectionSnapshotTranslation | null =
    translations.find((translation) => translation.language === previewLanguage) ?? null;

  useEffect(() => {
    if (!selectedVersion) return;

    const viewport = previewViewportRef.current;
    const canvas = previewCanvasRef.current;
    if (!viewport || !canvas) return;

    const updatePreviewSize = () => {
      const scale = Math.min(1, viewport.clientWidth / 1280);
      setPreviewScale(scale > 0 ? scale : 1);
      setPreviewHeight(canvas.scrollHeight * (scale > 0 ? scale : 1));
    };

    updatePreviewSize();

    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(updatePreviewSize);
    observer.observe(viewport);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [previewLanguage, selectedVersion]);

  function openVersion(versionId: string) {
    setSelectedVersionId(versionId);
    setPreviewLanguage('EN');
  }

  function backToList() {
    setSelectedVersionId(null);
  }

  async function handleConfirmRollback() {
    if (!selectedVersionId || !selectedVersion) return;

    setIsRollingBack(true);
    try {
      const trimmedReason = reason.trim();
      const result = await rollback(
        selectedVersionId,
        trimmedReason ? { reason: trimmedReason } : {},
      );

      if (!result.rolledBack) {
        toast.info('This is already the current version - nothing to restore.');
        for (const warning of result.warnings) {
          toast.warning(warning);
        }
        setConfirmOpen(false);
        setReason('');
        setSelectedVersionId(null);
        return;
      }

      toast.success(
        `Restored to version ${selectedVersion.versionNumber}. The section's previous state is now version ${result.preRollbackVersionNumber}.`,
      );

      for (const warning of result.warnings) {
        toast.warning(warning);
      }

      setConfirmOpen(false);
      setReason('');
      setSelectedVersionId(null);
      onRolledBack();
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to restore this version. Please try again.';
      toast.error(message);
    } finally {
      setIsRollingBack(false);
    }
  }

  async function handleConfirmDelete() {
    if (!versionPendingDelete) return;

    setIsDeleting(true);
    try {
      const refreshed = await remove(versionPendingDelete.id, page);
      if (refreshed && page > refreshed.meta.totalPages) {
        setPage(Math.max(refreshed.meta.totalPages, 1));
      }
      toast.success(`Version ${versionPendingDelete.versionNumber} deleted.`);
      setVersionPendingDelete(null);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to delete this version. Please try again.';
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetContent side="right" className="flex w-[95vw] flex-col sm:!w-[50vw] sm:!max-w-[50vw]">
          <SheetHeader>
            <SheetTitle>
              {selectedVersion ? `Version ${selectedVersion.versionNumber}` : 'Version History'}
            </SheetTitle>
            <SheetDescription>
              {selectedVersion
                ? "Review this version's content before restoring it."
                : 'Every saved change to this section, newest first.'}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-4 pb-4">
            {!selectedVersionId ? (
              <>
                {versionsQuery.isLoading && (
                  <p className="text-saat-muted py-8 text-center text-sm">Loading history...</p>
                )}

                {versionsQuery.isError && (
                  <p className="py-8 text-center text-sm text-red-600">
                    Couldn&apos;t load version history. Please try again.
                  </p>
                )}

                {versionsQuery.isSuccess && versions.length === 0 && (
                  <p className="text-saat-muted py-8 text-center text-sm">
                    No version history yet. History starts recording once this section is saved.
                  </p>
                )}

                {versions.length > 0 && (
                  <ul className="space-y-2">
                    {versions.map((version) => (
                      <li
                        key={version.id}
                        className="border-saat-border hover:border-saat-blue flex items-center gap-1 rounded-lg border bg-white transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => openVersion(version.id)}
                          className="flex flex-1 flex-col items-start gap-0.5 px-3.5 py-3 text-left"
                        >
                          <span className="text-saat-ink text-sm font-semibold">
                            Version {version.versionNumber}
                          </span>
                          <span
                            className="text-saat-muted text-xs"
                            title={formatAbsoluteDate(version.createdAt)}
                          >
                            {formatRelativeTime(version.createdAt)} &middot;{' '}
                            {version.creator?.fullName ?? 'System'}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete version ${version.versionNumber}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setVersionPendingDelete(version);
                          }}
                          className="mr-3 text-[#98A2B3] transition-colors hover:text-red-600"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {meta && meta.totalPages > 1 && (
                  <div className="text-saat-muted mt-4 flex items-center justify-between text-[10px]">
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
              </>
            ) : (
              <div className="space-y-4">
                <Button type="button" variant="outline" size="sm" onClick={backToList}>
                  &larr; Back to history
                </Button>

                {versionQuery.isLoading && (
                  <p className="text-saat-muted py-8 text-center text-sm">Loading version...</p>
                )}

                {versionQuery.isError && (
                  <p className="py-8 text-center text-sm text-red-600">
                    Couldn&apos;t load this version. Please try again.
                  </p>
                )}

                {selectedVersion && (
                  <>
                    <div className="flex items-center justify-between">
                      <Tabs
                        value={previewLanguage}
                        onValueChange={(value) => setPreviewLanguage(value as LanguageCode)}
                      >
                        <TabsList className="h-9">
                          <TabsTrigger value="EN">English</TabsTrigger>
                          <TabsTrigger value="KM">Khmer</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>

                    <div
                      ref={previewViewportRef}
                      className="border-saat-border w-full min-w-0 overflow-hidden rounded-xl border"
                      style={previewHeight !== null ? { height: `${previewHeight}px` } : undefined}
                    >
                      <div
                        ref={previewCanvasRef}
                        className="w-[1280px]"
                        style={{
                          transform: `scale(${previewScale})`,
                          transformOrigin: 'top left',
                        }}
                      >
                        <SectionTypePreview
                          sectionType={selectedVersion.snapshot.section.sectionType}
                          sectionKey={selectedVersion.snapshot.section.sectionKey ?? sectionKey}
                          slug={slug}
                          project={project}
                          title={selectedTranslation?.title ?? null}
                          subtitle={selectedTranslation?.subtitle ?? null}
                          description={selectedTranslation?.description ?? null}
                          buttonText={selectedTranslation?.buttonText ?? null}
                          contentJson={selectedTranslation?.contentJson ?? null}
                          primaryMedia={selectedVersion.snapshot.section.primaryMedia}
                        />
                      </div>
                    </div>

                    <Button
                      type="button"
                      onClick={() => setConfirmOpen(true)}
                      className="bg-saat-blue hover:bg-saat-dark w-fit self-start px-4 text-white"
                    >
                      <History className="size-4" />
                      Restore this version
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Restore version {selectedVersion?.versionNumber}?</DialogTitle>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <p className="text-saat-muted text-sm">
              This will overwrite the section&apos;s current content with version{' '}
              {selectedVersion?.versionNumber}. The section&apos;s current state is itself saved as
              a new version first, so this can be undone.
            </p>

            <div>
              <Label htmlFor="rollback-reason" className="mb-1.5 block text-xs font-semibold">
                Reason (optional)
              </Label>
              <Textarea
                id="rollback-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="e.g. Reverting an unintended edit"
                disabled={isRollingBack}
              />
            </div>
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={isRollingBack}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleConfirmRollback()}
              disabled={isRollingBack}
              className="bg-saat-blue hover:bg-saat-dark w-full text-white sm:w-auto"
            >
              {isRollingBack ? 'Restoring...' : 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(versionPendingDelete)}
        onOpenChange={(next) => !next && setVersionPendingDelete(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete version {versionPendingDelete?.versionNumber}?</DialogTitle>
          </DialogHeader>

          <div className="py-2">
            <p className="text-saat-muted text-sm">
              This permanently removes this version&apos;s history entry. This cannot be undone.
            </p>
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setVersionPendingDelete(null)}
              disabled={isDeleting}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
              disabled={isDeleting}
              className="w-full sm:w-auto"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
