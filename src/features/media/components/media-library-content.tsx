'use client';

import { useMemo, useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  LayoutGrid,
  List,
  Loader2,
  RefreshCw,
  Search,
  TriangleAlert,
  Upload,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';
import { cn } from '@/lib/utils';
import Link from 'next/link';

import { useMediaList } from '../hooks/use-media-list';
import { useMediaSummary } from '../hooks/use-media-summary';
import { deleteMedia } from '../api/media-api';
import { MediaCard } from './media-card';
import { UploadMediaDialog } from './upload-media-dialog';
import type { MediaAsset, MediaProjectCode } from '../types';

const PAGE_SIZE = 12;

type ViewMode = 'grid' | 'list';
type UsageFilter = 'all' | 'inUse' | 'unused';

const PROJECT_FILTER_OPTIONS: Array<{ value: MediaProjectCode | ''; label: string }> = [
  { value: '', label: 'All Projects' },
  { value: 'WATER', label: 'SAAT Water' },
  { value: 'WASH', label: 'SAAT Wash' },
];

const TYPE_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'All File Types' },
  { value: 'IMAGE', label: 'Images' },
  { value: 'DOCUMENT', label: 'Documents' },
  { value: 'VIDEO', label: 'Videos' },
];

const USAGE_FILTER_OPTIONS: Array<{ value: UsageFilter; label: string }> = [
  { value: 'all', label: 'All Usage' },
  { value: 'inUse', label: 'In Use' },
  { value: 'unused', label: 'Unused' },
];

function StatCard({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="border-saat-border rounded-[11px] border bg-white p-[15px] shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      <div className="text-saat-muted text-[10px] font-bold">{label}</div>
      <div className="text-saat-ink mt-[7px] text-[21px] font-bold">{value}</div>
      <div className="mt-[3px] text-[8px] text-[#98A2B3]">{hint}</div>
    </div>
  );
}

export function MediaLibraryContent({ slug }: { slug: ProjectSlug }) {
  const queryClient = useQueryClient();
  const project = PROJECTS[slug];

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState<MediaProjectCode | ''>(project.code);
  const [typeFilter, setTypeFilter] = useState('');
  const [usageFilter, setUsageFilter] = useState<UsageFilter>('all');
  const [view, setView] = useState<ViewMode>('grid');
  const [page, setPage] = useState(1);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MediaAsset | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const listParams = useMemo(
    () => ({
      project: projectFilter || undefined,
      mediaType: typeFilter || undefined,
      search: debouncedSearch || undefined,
      page,
      limit: PAGE_SIZE,
      usage: usageFilter,
    }),
    [projectFilter, typeFilter, debouncedSearch, page, usageFilter],
  );

  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } =
    useMediaList(listParams);
  const {
    data: summary,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    refetch: refetchSummary,
  } = useMediaSummary(projectFilter || undefined);

  const visibleItems = useMemo(() => data?.data ?? [], [data]);
  const isQueryTransitioning = isPlaceholderData || isFetching;

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(timeout);
  }, [search]);

  function invalidateMedia() {
    void queryClient.invalidateQueries({ queryKey: ['media', 'list'] });
    void queryClient.invalidateQueries({ queryKey: ['media', 'summary'] });
  }

  function handleRefresh() {
    void refetch();
    void refetchSummary();
  }

  async function confirmDelete() {
    if (!pendingDelete || isQueryTransitioning) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteMedia(pendingDelete.id);
      setPendingDelete(null);
      invalidateMedia();
    } catch {
      setDeleteError('Failed to delete media. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  }

  const rawMeta = data?.meta;
  const meta = useMemo(
    () =>
      rawMeta
        ? {
            page: rawMeta.page,
            limit: rawMeta.limit,
            total: rawMeta.total,
            totalPages: rawMeta.totalPages,
          }
        : undefined,
    [rawMeta],
  );

  const currentPage = meta ? Math.min(page, meta.totalPages || 1) : page;
  const startRange = meta ? (currentPage - 1) * meta.limit + 1 : 0;
  const endRange = meta ? Math.min(currentPage * meta.limit, meta.total) : 0;

  return (
    <div>
      <header className="mb-5 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center">
            <h1 className="text-saat-ink text-[27px] leading-tight font-semibold">Media Library</h1>
            <span className="border-saat-border ml-2.5 inline-flex items-center gap-1.5 rounded-full border bg-white px-2 py-1 text-xs">
              <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
              {project.label}
            </span>
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Upload, browse and manage media used across {project.label} CMS content.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isFetching || isSummaryLoading}
          >
            <RefreshCw
              className={cn('size-4', (isFetching || isSummaryLoading) && 'animate-spin')}
            />
            Refresh
          </Button>
          <Button onClick={() => setUploadOpen(true)}>
            <Upload className="size-4" />
            Upload Media
          </Button>
        </div>
      </header>

      {isSummaryError && (
        <div className="border-saat-border mb-4 rounded-[11px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Summary could not be loaded. Refresh to retry.
        </div>
      )}

      <section className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Assets"
          value={summary?.total ?? 0}
          hint="All media in this workspace"
        />
        <StatCard label="Images" value={summary?.images ?? 0} hint="JPG, PNG and WebP" />
        <StatCard
          label="Documents"
          value={summary?.documents ?? 0}
          hint="PDF and supporting files"
        />
        <StatCard label="In Use" value={summary?.inUse ?? 0} hint="Referenced by CMS sections" />
      </section>

      <div className="border-saat-border mb-4 flex flex-wrap items-center gap-2.5 rounded-[10px] border bg-white p-3">
        <div className="relative w-full sm:w-[310px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8995A6]" />
          <input
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Search media..."
            className="border-cad2de focus:ring-saat-blue h-[38px] w-full rounded-lg border border-[#CAD2DE] bg-white pr-3 pl-9 text-xs text-[#44546F] outline-none focus:ring-2"
          />
        </div>

        <select
          value={projectFilter}
          onChange={(event) => {
            setProjectFilter(event.target.value as MediaProjectCode | '');
            setPage(1);
          }}
          className="border-saat-border focus:ring-saat-blue h-[38px] min-w-[140px] rounded-lg border bg-white px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
        >
          {PROJECT_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(event) => {
            setTypeFilter(event.target.value);
            setPage(1);
          }}
          className="border-saat-border focus:ring-saat-blue h-[38px] min-w-[140px] rounded-lg border bg-white px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
        >
          {TYPE_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          value={usageFilter}
          onChange={(event) => {
            setUsageFilter(event.target.value as UsageFilter);
            setPage(1);
          }}
          className="border-saat-border focus:ring-saat-blue h-[38px] min-w-[140px] rounded-lg border bg-white px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
        >
          {USAGE_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <div className="flex-1" />

        <div className="border-saat-border flex gap-1 rounded-lg border bg-[#F8FAFC] p-1">
          <button
            type="button"
            aria-label="Grid view"
            onClick={() => setView('grid')}
            className={cn(
              'grid size-[29px] place-items-center rounded-md transition-colors',
              view === 'grid' ? 'text-saat-blue bg-white shadow-sm' : 'text-[#7A8699]',
            )}
          >
            <LayoutGrid className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="List view"
            onClick={() => setView('list')}
            className={cn(
              'grid size-[29px] place-items-center rounded-md transition-colors',
              view === 'list' ? 'text-saat-blue bg-white shadow-sm' : 'text-[#7A8699]',
            )}
          >
            <List className="size-3.5" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div
          className={cn(
            'grid gap-3.5',
            view === 'grid' ? 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1',
          )}
        >
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="border-saat-border h-[230px] animate-pulse rounded-[11px] border bg-white"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-24 text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
            <TriangleAlert className="size-5" />
          </div>
          <h2 className="text-saat-ink text-lg font-semibold">Couldn&apos;t load media</h2>
          <p className="text-saat-muted text-sm">Check that the API is running and try again.</p>
          <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />
            Retry
          </Button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="border-saat-border flex flex-col items-center gap-2 rounded-[11px] border bg-white py-20 text-center">
          <ImageOff className="text-saat-muted size-7" />
          <p className="text-saat-ink text-sm font-semibold">No media found</p>
          <p className="text-saat-muted text-xs">
            Try adjusting your filters or upload a new asset.
          </p>
        </div>
      ) : view === 'grid' ? (
        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-3 xl:grid-cols-4">
          {visibleItems.map((item, index) => (
            <MediaCard
              key={item.id}
              media={item}
              index={index}
              href={`/admin/${slug}/media/${item.id}`}
              disabled={isQueryTransitioning}
              onDelete={(media) => {
                if (!isQueryTransitioning) {
                  setPendingDelete(media);
                }
              }}
            />
          ))}
        </section>
      ) : (
        <section className="border-saat-border overflow-hidden rounded-[11px] border bg-white">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-saat-border border-b bg-[#FBFCFE]">
                {['File', 'Type', 'Scope', 'Usage', 'Size'].map((heading) => (
                  <th
                    key={heading}
                    className="text-saat-muted px-3 py-2.5 text-left text-[10px] font-semibold tracking-[0.05em] uppercase"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((item) => (
                <tr key={item.id} className="border-saat-border border-b last:border-0">
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/admin/${slug}/media/${item.id}`}
                      className="text-saat-ink block truncate text-xs font-medium hover:underline"
                    >
                      {item.originalFilename}
                    </Link>
                  </td>
                  <td className="text-saat-muted px-3 py-2.5 text-xs">{item.mediaType}</td>
                  <td className="text-saat-muted px-3 py-2.5 text-xs">{item.project}</td>
                  <td className="text-saat-muted px-3 py-2.5 text-xs">
                    {item.usageCount > 0 ? `Used (${item.usageCount})` : 'Unused'}
                  </td>
                  <td className="text-saat-muted px-3 py-2.5 text-xs">
                    {item.width && item.height ? `${item.width} × ${item.height}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="text-saat-muted mt-4 flex items-center justify-between text-[10px]">
          <span>
            Showing {startRange} to {endRange} of {meta.total} media assets
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous page"
              disabled={meta.page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="border-saat-border grid size-[29px] place-items-center rounded-md border bg-white text-[#5F6D82] disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </button>
            {Array.from({ length: meta.totalPages }).map((_, index) => {
              const pageNumber = index + 1;

              if (
                pageNumber !== 1 &&
                pageNumber !== meta.totalPages &&
                Math.abs(pageNumber - currentPage) > 1
              ) {
                if (pageNumber === 2 || pageNumber === meta.totalPages - 1) {
                  return (
                    <span key={pageNumber} className="px-1 text-[#5F6D82]">
                      …
                    </span>
                  );
                }

                return null;
              }

              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  className={cn(
                    'grid size-[29px] place-items-center rounded-md border text-[10px]',
                    pageNumber === currentPage
                      ? 'border-saat-blue bg-saat-blue text-white'
                      : 'border-saat-border bg-white text-[#5F6D82]',
                  )}
                >
                  {pageNumber}
                </button>
              );
            })}
            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage >= meta.totalPages}
              onClick={() => setPage((value) => Math.min(meta.totalPages, value + 1))}
              className="border-saat-border grid size-[29px] place-items-center rounded-md border bg-white text-[#5F6D82] disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}

      <UploadMediaDialog
        open={uploadOpen}
        defaultProject={project.code}
        onClose={() => setUploadOpen(false)}
        onUploaded={invalidateMedia}
      />

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="border-saat-border w-full max-w-sm rounded-2xl border bg-white p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-saat-ink text-base font-semibold">Delete media?</h2>
            <p className="text-saat-muted mt-1.5 text-sm">
              <span className="text-saat-ink font-medium">{pendingDelete.originalFilename}</span>{' '}
              will be permanently removed. This cannot be undone.
            </p>
            {deleteError && <p className="mt-2 text-sm font-medium text-red-600">{deleteError}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setPendingDelete(null)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={isDeleting}>
                {isDeleting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Deleting…
                  </>
                ) : (
                  'Delete'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
