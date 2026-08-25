'use client';

import { AlertTriangle, ListFilter, Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { PROJECTS, type ProjectSlug } from '@/lib/projects';
import { cn } from '@/lib/utils';

import { useCmsSections, useCmsSectionStats } from '../hooks/use-cms-sections';
import type { CmsSection, CmsSectionStatus } from '../types';

const STATUS_STYLES: Record<CmsSectionStatus, { pill: string; label: string }> = {
  PUBLISHED: { pill: 'bg-emerald-50 text-emerald-700', label: 'Published' },
  DRAFT: { pill: 'bg-gray-100 text-gray-600', label: 'Draft' },
  HIDDEN: { pill: 'bg-amber-50 text-amber-700', label: 'Hidden' },
  ARCHIVED: { pill: 'bg-gray-50 text-gray-500', label: 'Archived' },
};

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} minute${diffMin > 1 ? 's' : ''} ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hour${diffHr > 1 ? 's' : ''} ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} day${diffDay > 1 ? 's' : ''} ago`;
  const diffWk = Math.floor(diffDay / 7);
  return `${diffWk} week${diffWk > 1 ? 's' : ''} ago`;
}

function SummarySkeleton() {
  return (
    <div className="grid grid-cols-4 gap-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="border-saat-border rounded-xl border bg-white p-3.5">
          <div className="h-2.5 w-16 animate-pulse rounded bg-gray-200" />
          <div className="mt-2 h-5 w-10 animate-pulse rounded bg-gray-200" />
        </div>
      ))}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="border-saat-border rounded-xl border bg-white">
      <div className="p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-b border-gray-100 py-3 last:border-0"
          >
            <div className="h-4 w-4 animate-pulse rounded bg-gray-200" />
            <div className="h-4 w-40 animate-pulse rounded bg-gray-200" />
            <div className="h-4 w-16 animate-pulse rounded bg-gray-200" />
            <div className="h-4 w-16 animate-pulse rounded bg-gray-200" />
            <div className="h-5 w-16 animate-pulse rounded-full bg-gray-200" />
            <div className="ml-auto h-4 w-20 animate-pulse rounded bg-gray-200" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
      <AlertTriangle className="mx-auto mb-3 size-8 text-red-400" />
      <p className="text-sm font-semibold text-red-700">Failed to load data</p>
      <p className="mt-1 text-xs text-red-500">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
      >
        <RefreshCw className="size-3.5" />
        Retry
      </button>
    </div>
  );
}

export function CmsSectionsContent({ project: slug }: { project: ProjectSlug }) {
  const project = PROJECTS[slug];
  const projectCode = project.code;
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const limit = 8;

  const {
    data: sectionsData,
    isLoading: sectionsLoading,
    isError: sectionsError,
    error: sectionsErrorObj,
    refetch: refetchSections,
  } = useCmsSections(projectCode, {
    page,
    limit,
    ...(statusFilter ? { status: statusFilter } : {}),
  });

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    error: statsErrorObj,
    refetch: refetchStats,
  } = useCmsSectionStats(projectCode);

  const sections = sectionsData?.data ?? [];
  const meta = sectionsData?.meta;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <div>
      <div className="mb-5 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-saat-ink text-[27px] font-bold tracking-tight">CMS Sections</h1>
            <span className="border-saat-water/30 bg-saat-water/10 text-saat-water inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold">
              <span className="bg-saat-water size-1.5 rounded-full" />
              {project.label}
            </span>
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Create, edit, reorder, preview and manage website content sections.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled
            title="Coming soon"
            className="text-saat-ink inline-flex h-10 cursor-not-allowed items-center gap-2 rounded-lg border border-[#CBD3DE] bg-white px-3.5 text-xs font-bold opacity-50"
          >
            <ListFilter className="size-4" />
            Reorder Sections
          </button>
          <Link
            href={`/admin/${slug}/cms/create`}
            className="bg-saat-blue hover:bg-saat-dark inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-xs font-bold text-white transition-colors"
          >
            <Plus className="size-4" />
            Create Section
          </Link>
        </div>
      </div>

      {statsLoading ? (
        <SummarySkeleton />
      ) : statsError ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600">
          Failed to load stats: {statsErrorObj?.message ?? 'Unknown error'}
          <button
            type="button"
            onClick={() => refetchStats()}
            className="ml-2 underline hover:text-red-800"
          >
            Retry
          </button>
        </div>
      ) : stats ? (
        <div className="mb-4 grid grid-cols-4 gap-3">
          {[
            { label: 'Total Sections', value: stats.total },
            { label: 'Published', value: stats.published },
            { label: 'Draft', value: stats.draft },
            { label: 'Hidden / Archived', value: stats.hidden + stats.archived },
          ].map((card) => (
            <div
              key={card.label}
              className="border-saat-border rounded-xl border bg-white p-3.5 shadow-[0_1px_2px_rgba(16,24,40,.03)]"
            >
              <div className="text-saat-muted text-[10px] font-semibold">{card.label}</div>
              <div className="text-saat-ink mt-2 text-[21px] font-bold">{card.value}</div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="border-saat-border mb-3.5 flex items-center gap-2.5 rounded-xl border bg-white px-3 py-2.5">
        <span className="text-saat-muted mr-2 text-[10px]">Filter by status</span>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-[38px] min-w-[145px] rounded-lg border border-[#CAD2DE] bg-white px-3 text-[11px] text-[#44546F] outline-none"
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="HIDDEN">Hidden</option>
          <option value="ARCHIVED">Archived</option>
        </select>

        <div className="flex-1" />
        {meta && (
          <span className="text-saat-muted text-[10px]">
            Showing {meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1}–
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
          </span>
        )}
      </div>

      {sectionsLoading ? (
        <TableSkeleton />
      ) : sectionsError ? (
        <ErrorState
          message={sectionsErrorObj?.message ?? 'Unknown error'}
          onRetry={() => refetchSections()}
        />
      ) : (
        <div className="border-saat-border overflow-x-auto rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
          <table className="w-full min-w-[1440px] border-collapse">
            <thead>
              <tr className="border-saat-border border-b bg-[#FBFCFE]">
                <th className="w-[42px] px-3 py-2.5 text-left text-[9px] font-semibold tracking-wider text-[#7D8899] uppercase" />
                <th className="px-3 py-2.5 text-left text-[9px] font-semibold tracking-wider text-[#7D8899] uppercase">
                  Section
                </th>
                <th className="px-3 py-2.5 text-left text-[9px] font-semibold tracking-wider text-[#7D8899] uppercase">
                  Page
                </th>
                <th className="px-3 py-2.5 text-left text-[9px] font-semibold tracking-wider text-[#7D8899] uppercase">
                  Type
                </th>
                <th className="px-3 py-2.5 text-left text-[9px] font-semibold tracking-wider text-[#7D8899] uppercase">
                  Status
                </th>
                <th className="px-3 py-2.5 text-left text-[9px] font-semibold tracking-wider text-[#7D8899] uppercase">
                  Visibility
                </th>
                <th className="px-3 py-2.5 text-left text-[9px] font-semibold tracking-wider text-[#7D8899] uppercase">
                  Order
                </th>
                <th className="px-3 py-2.5 text-left text-[9px] font-semibold tracking-wider text-[#7D8899] uppercase">
                  Last Updated
                </th>
                <th className="w-[100px] px-3 py-2.5 text-left text-[9px] font-semibold tracking-wider text-[#7D8899] uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {sections.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-saat-muted px-4 py-16 text-center text-xs">
                    No sections found.
                  </td>
                </tr>
              ) : (
                sections.map((section: CmsSection) => {
                  const style = STATUS_STYLES[section.status];
                  const isVisible = section.status === 'PUBLISHED';

                  return (
                    <tr key={section.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3 text-[17px] text-[#A3ADBC]">⋮⋮</td>
                      <td className="px-3 py-3">
                        <div className="text-saat-ink text-[11px] font-bold">
                          {section.sectionKey}
                        </div>
                        <div className="text-saat-muted mt-0.5 text-[9px]">
                          {section.sectionKey}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[10px] text-[#44546F]">{section.pageKey}</td>
                      <td className="px-3 py-3 text-[10px] text-[#44546F]">
                        {section.sectionType}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold',
                            style.pill,
                          )}
                        >
                          {style.label}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex items-center gap-1.5 text-[9px] text-[#526176]">
                          <span
                            className={cn(
                              'size-1.5 rounded-full',
                              isVisible
                                ? 'bg-[#23A36D]'
                                : section.status === 'HIDDEN'
                                  ? 'bg-[#E6A700]'
                                  : 'bg-[#AAB4C2]',
                            )}
                          />
                          {isVisible ? 'Visible' : 'Hidden'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-[10px] text-[#44546F]">
                        {section.displayOrder}
                      </td>
                      <td className="px-3 py-3 text-[10px] text-[#44546F]">
                        {timeAgo(section.updatedAt)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/admin/${slug}/cms/${section.id}`}
                            aria-label={`Edit ${section.sectionKey}`}
                            className="border-saat-border grid size-[30px] place-items-center rounded-lg border bg-white text-[#5F6D82] transition-colors hover:bg-gray-50 hover:text-[#344054]"
                          >
                            <svg
                              className="size-3.5"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.9"
                            >
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" />
                            </svg>
                          </Link>
                          <Link
                            href={`/admin/${slug}/cms/${section.id}/preview`}
                            aria-label={`Preview ${section.sectionKey}`}
                            className="border-saat-border grid size-[30px] place-items-center rounded-lg border bg-white text-[#5F6D82] transition-colors hover:bg-gray-50 hover:text-[#344054]"
                          >
                            <svg
                              className="size-3.5"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.9"
                            >
                              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
                              <circle cx="12" cy="12" r="2.5" />
                            </svg>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {meta && totalPages > 1 && (
            <div className="text-saat-muted flex h-[55px] items-center justify-between border-t border-gray-100 px-3.5 text-[10px]">
              <span>
                Showing {(meta.page - 1) * meta.limit + 1} to{' '}
                {Math.min(meta.page * meta.limit, meta.total)} of {meta.total} sections
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="border-saat-border grid size-[29px] place-items-center rounded-lg border bg-white text-[10px] text-[#5F6D82] disabled:opacity-40"
                >
                  ‹
                </button>
                {totalPages <= 7 ? (
                  Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={cn(
                        'grid size-[29px] place-items-center rounded-lg border text-[10px]',
                        p === page
                          ? 'border-saat-blue bg-saat-blue text-white'
                          : 'border-saat-border bg-white text-[#5F6D82]',
                      )}
                    >
                      {p}
                    </button>
                  ))
                ) : (
                  <>
                    {page > 3 && (
                      <button
                        key={0}
                        type="button"
                        onClick={() => setPage(1)}
                        className="border-saat-border grid size-[29px] place-items-center rounded-lg border bg-white text-[10px] text-[#5F6D82]"
                      >
                        1
                      </button>
                    )}
                    {page - 2 > 1 && <span className="text-saat-muted mx-1 text-[10px]">…</span>}
                    {Array.from({ length: 5 }, (_, i) => i + Math.max(1, page - 2)).map((p) => {
                      if (p > totalPages - 1) return null;
                      if (p === 1 || p === totalPages) return null;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPage(p)}
                          className={cn(
                            'grid size-[29px] place-items-center rounded-lg border text-[10px]',
                            p === page
                              ? 'border-saat-blue bg-saat-blue text-white'
                              : 'border-saat-border bg-white text-[#5F6D82]',
                          )}
                        >
                          {p}
                        </button>
                      );
                    })}
                    {totalPages - 1 > page && (
                      <span className="text-saat-muted mx-1 text-[10px]">…</span>
                    )}
                    {totalPages > 3 && (
                      <button
                        key={totalPages}
                        type="button"
                        onClick={() => setPage(totalPages)}
                        className="border-saat-border grid size-[29px] place-items-center rounded-lg border bg-white text-[10px] text-[#5F6D82]"
                      >
                        {totalPages}
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="border-saat-border grid size-[29px] place-items-center rounded-lg border bg-white text-[10px] text-[#5F6D82] disabled:opacity-40"
                >
                  ›
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
