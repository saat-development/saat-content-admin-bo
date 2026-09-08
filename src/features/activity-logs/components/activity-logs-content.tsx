'use client';

import {
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Search,
  TriangleAlert,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import {
  useActivityLogSummary,
  useActivityLogs,
  useExportActivityLogs,
} from '../hooks/use-activity-logs';
import {
  ACTION_FILTER_OPTIONS,
  ACTION_PILL_CLASSES,
  ENTITY_TYPE_FILTER_OPTIONS,
  PROJECT_PILL_CLASSES,
  formatActionLabel,
  formatEntityType,
  formatLogTimestamp,
  formatProjectLabel,
  getActionPillStyle,
  initialsFor,
} from '../lib/format';
import type { AuditLog, AuditLogListParams, AuditLogProjectFilter } from '../types';

const PAGE_SIZE = 20;

type DateRangePreset = '7d' | 'today' | '30d' | 'custom';

const PROJECT_FILTER_OPTIONS: Array<{ value: AuditLogProjectFilter | ''; label: string }> = [
  { value: '', label: 'All Projects' },
  { value: 'WATER', label: 'SAAT Water' },
  { value: 'WASH', label: 'SAAT Wash' },
  { value: 'GLOBAL', label: 'Global' },
];

const DATE_RANGE_OPTIONS: Array<{ value: DateRangePreset; label: string }> = [
  { value: '7d', label: 'Last 7 days' },
  { value: 'today', label: 'Today' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'custom', label: 'Custom range' },
];

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function resolveDateRange(
  preset: DateRangePreset,
  customFrom: string,
  customTo: string,
): { fromDate?: string; toDate?: string } {
  const now = new Date();

  if (preset === 'custom') {
    return {
      fromDate: customFrom ? startOfDay(new Date(customFrom)).toISOString() : undefined,
      toDate: customTo ? endOfDay(new Date(customTo)).toISOString() : undefined,
    };
  }

  if (preset === 'today') {
    return { fromDate: startOfDay(now).toISOString(), toDate: endOfDay(now).toISOString() };
  }

  const daysBack = preset === '30d' ? 29 : 6;
  const from = new Date(now);
  from.setDate(from.getDate() - daysBack);

  return { fromDate: startOfDay(from).toISOString(), toDate: endOfDay(now).toISOString() };
}

function matchesQuickFilter(log: AuditLog, query: string): boolean {
  if (!query) return true;

  const haystack = [
    log.actor?.fullName,
    log.actor?.email,
    formatActionLabel(log.action),
    formatEntityType(log.entityType),
    log.description,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return haystack.includes(query.toLowerCase());
}

function SummaryCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | null;
  hint: string;
}) {
  return (
    <div className="border-saat-border rounded-[10px] border bg-white p-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      <div className="text-saat-muted text-[10px] font-semibold">{label}</div>
      <div className="text-saat-ink mt-1.5 text-[22px] font-bold">
        {value === null ? '—' : value.toLocaleString()}
      </div>
      <div className="mt-[3px] text-[8px] text-[#98A2B3]">{hint}</div>
    </div>
  );
}

function ActorCell({ log }: { log: AuditLog }) {
  const name = log.actor?.fullName ?? 'System';
  const email = log.actor?.email ?? 'Automated action';

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-saat-ink grid size-[29px] shrink-0 place-items-center rounded-full bg-[#E9EEF5] text-[9px] font-bold">
        {initialsFor(name)}
      </span>
      <div className="min-w-0">
        <strong className="block truncate text-[10px] text-[#344054]">{name}</strong>
        <span className="block truncate text-[8px] text-[#8A96A8]">{email}</span>
      </div>
    </div>
  );
}

export function ActivityLogsContent() {
  const [quickFilter, setQuickFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState<AuditLogProjectFilter | ''>('');
  const [actionFilter, setActionFilter] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState('');
  const [datePreset, setDatePreset] = useState<DateRangePreset>('7d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [page, setPage] = useState(1);

  const { fromDate, toDate } = resolveDateRange(datePreset, customFrom, customTo);

  const listParams = useMemo<AuditLogListParams>(
    () => ({
      project: projectFilter || undefined,
      action: actionFilter || undefined,
      entityType: entityTypeFilter || undefined,
      fromDate,
      toDate,
      page,
      limit: PAGE_SIZE,
    }),
    [projectFilter, actionFilter, entityTypeFilter, fromDate, toDate, page],
  );

  const { data, isLoading, isError, isFetching, refetch } = useActivityLogs(listParams);
  const summary = useActivityLogSummary();
  const exportLogs = useExportActivityLogs();

  const rows = useMemo(() => data?.data ?? [], [data]);
  const visibleRows = useMemo(
    () => rows.filter((log) => matchesQuickFilter(log, quickFilter)),
    [rows, quickFilter],
  );

  function applyFilterChange(update: () => void) {
    update();
    setPage(1);
  }

  function handleExport() {
    exportLogs.mutate(
      {
        project: projectFilter || undefined,
        action: actionFilter || undefined,
        entityType: entityTypeFilter || undefined,
        fromDate,
        toDate,
      },
      {
        onSuccess: ({ data: csv, filename }) => {
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          link.remove();
          URL.revokeObjectURL(url);
        },
      },
    );
  }

  const meta = data?.meta;
  const currentPage = meta ? Math.min(page, meta.totalPages || 1) : page;
  const startRange = meta && meta.total > 0 ? (currentPage - 1) * meta.limit + 1 : 0;
  const endRange = meta ? Math.min(currentPage * meta.limit, meta.total) : 0;

  return (
    <div>
      <header className="mb-5 flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div>
          <h1 className="text-saat-ink text-[27px] leading-tight font-semibold">Activity Logs</h1>
          <p className="text-saat-muted mt-1.5 text-xs">
            Review important admin actions across SAAT Water, SAAT Wash, and global account
            activity.
          </p>
        </div>

        <Button variant="outline" onClick={handleExport} disabled={exportLogs.isPending}>
          <Download className={cn('size-4', exportLogs.isPending && 'animate-pulse')} />
          {exportLogs.isPending ? 'Exporting…' : 'Export Logs'}
        </Button>
      </header>

      {exportLogs.isError && (
        <div className="border-saat-border mb-4 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          Export failed. Please try again.
        </div>
      )}

      <section className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          label="Total Events"
          value={summary.data?.total ?? null}
          hint="Across all projects"
        />
        <SummaryCard
          label="Today"
          value={summary.data?.today ?? null}
          hint="Recorded admin actions"
        />
        <SummaryCard
          label="Content Changes"
          value={summary.data?.contentChanges ?? null}
          hint="CMS sections and media"
        />
        <SummaryCard
          label="System / Auth"
          value={summary.data?.systemAuth ?? null}
          hint="Login, settings and account activity"
        />
      </section>

      <div className="border-saat-border mb-4 flex flex-wrap items-center gap-2.5 rounded-[10px] border bg-white p-3">
        <div className="relative w-full sm:w-[280px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8995A6]" />
          <input
            value={quickFilter}
            onChange={(event) => setQuickFilter(event.target.value)}
            placeholder="Filter loaded results..."
            className="border-cad2de focus:ring-saat-blue h-[38px] w-full rounded-lg border border-[#CAD2DE] bg-white pr-3 pl-9 text-xs text-[#44546F] outline-none focus:ring-2"
          />
        </div>

        <select
          value={projectFilter}
          onChange={(event) =>
            applyFilterChange(() =>
              setProjectFilter(event.target.value as AuditLogProjectFilter | ''),
            )
          }
          className="border-saat-border focus:ring-saat-blue h-[38px] min-w-[130px] rounded-lg border bg-white px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
        >
          {PROJECT_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          value={actionFilter}
          onChange={(event) => applyFilterChange(() => setActionFilter(event.target.value))}
          className="border-saat-border focus:ring-saat-blue h-[38px] min-w-[130px] rounded-lg border bg-white px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
        >
          {ACTION_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          value={entityTypeFilter}
          onChange={(event) => applyFilterChange(() => setEntityTypeFilter(event.target.value))}
          className="border-saat-border focus:ring-saat-blue h-[38px] min-w-[130px] rounded-lg border bg-white px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
        >
          {ENTITY_TYPE_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          value={datePreset}
          onChange={(event) =>
            applyFilterChange(() => setDatePreset(event.target.value as DateRangePreset))
          }
          className="border-saat-border focus:ring-saat-blue h-[38px] min-w-[130px] rounded-lg border bg-white px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
        >
          {DATE_RANGE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {datePreset === 'custom' && (
          <>
            <input
              type="date"
              aria-label="From date"
              value={customFrom}
              onChange={(event) => applyFilterChange(() => setCustomFrom(event.target.value))}
              className="border-saat-border focus:ring-saat-blue h-[38px] rounded-lg border bg-white px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
            />
            <input
              type="date"
              aria-label="To date"
              value={customTo}
              onChange={(event) => applyFilterChange(() => setCustomTo(event.target.value))}
              className="border-saat-border focus:ring-saat-blue h-[38px] rounded-lg border bg-white px-2.5 text-xs text-[#44546F] outline-none focus:ring-2"
            />
          </>
        )}

        <div className="flex-1" />

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="border-saat-border overflow-hidden rounded-[11px] border bg-white">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="border-saat-border h-12 animate-pulse border-b bg-slate-100/60 last:border-0"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="border-saat-border flex flex-col items-center gap-3 rounded-[11px] border bg-white py-20 text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
            <TriangleAlert className="size-5" />
          </div>
          <h2 className="text-saat-ink text-lg font-semibold">Couldn&apos;t load activity logs</h2>
          <p className="text-saat-muted text-sm">Check that the API is running and try again.</p>
          <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />
            Retry
          </Button>
        </div>
      ) : visibleRows.length === 0 ? (
        <div className="border-saat-border flex flex-col items-center gap-2 rounded-[11px] border bg-white py-20 text-center">
          <p className="text-saat-ink text-sm font-semibold">No activity found</p>
          <p className="text-saat-muted text-xs">Try adjusting your filters or date range.</p>
        </div>
      ) : (
        <section className="border-saat-border overflow-x-auto rounded-[11px] border bg-white">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="border-saat-border border-b bg-[#FBFCFE]">
                {['Time', 'Admin', 'Project', 'Action', 'Entity', 'Details', 'IP / Source'].map(
                  (heading) => (
                    <th
                      key={heading}
                      className="text-saat-muted px-3 py-2.5 text-left text-[9px] font-semibold tracking-[0.05em] uppercase"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((log) => {
                const projectKey = log.project ?? 'GLOBAL';
                const actionStyle = getActionPillStyle(log.action);

                return (
                  <tr key={log.id} className="border-saat-border border-b last:border-0">
                    <td className="text-saat-muted px-3 py-2.5 text-[10px] whitespace-nowrap">
                      {formatLogTimestamp(log.createdAt)}
                    </td>
                    <td className="px-3 py-2.5">
                      <ActorCell log={log} />
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[8px] font-bold',
                          PROJECT_PILL_CLASSES[projectKey],
                        )}
                      >
                        {formatProjectLabel(log.project)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2 py-1 text-[8px] font-extrabold',
                          ACTION_PILL_CLASSES[actionStyle],
                        )}
                      >
                        {formatActionLabel(log.action).toUpperCase()}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[10px] font-bold whitespace-nowrap text-[#344054]">
                      {formatEntityType(log.entityType)}
                    </td>
                    <td className="max-w-[260px] px-3 py-2.5 text-[10px] leading-relaxed text-[#667085]">
                      {log.description ?? '—'}
                    </td>
                    <td
                      className="px-3 py-2.5 text-[10px] whitespace-nowrap text-[#667085]"
                      title={log.userAgent ?? undefined}
                    >
                      {log.ipAddress ?? '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="text-saat-muted mt-4 flex items-center justify-between text-[10px]">
          <span>
            Showing {startRange} to {endRange} of {meta.total} activity records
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
    </div>
  );
}
