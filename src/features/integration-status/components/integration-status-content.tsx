'use client';

import {
  AlertTriangle,
  CheckCircle2,
  CircleSlash,
  RefreshCw,
  TriangleAlert,
  XCircle,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Button, buttonVariants } from '@/components/ui/button';
import { PROJECTS } from '@/lib/projects';
import { cn } from '@/lib/utils';

import { useIntegrationStatus } from '../hooks/use-integration-status';
import type { ConnectionStatus, IntegrationLog } from '../types';

const LOGS_LIMIT = 25;

const STATUS_META: Record<
  ConnectionStatus,
  {
    label: string;
    icon: typeof CheckCircle2;
    iconWrap: string;
    pill: string;
    dot: string;
    text: string;
  }
> = {
  CONNECTED: {
    label: 'Connected',
    icon: CheckCircle2,
    iconWrap: 'bg-[#EAF8F1] text-[#16865C]',
    pill: 'bg-[#EAF8F1] text-[#16865C]',
    dot: 'bg-[#23A36D]',
    text: 'text-[#16865C]',
  },
  DEGRADED: {
    label: 'Degraded',
    icon: AlertTriangle,
    iconWrap: 'bg-[#FFF6E5] text-[#9A6700]',
    pill: 'bg-[#FFF6E5] text-[#9A6700]',
    dot: 'bg-[#E6A700]',
    text: 'text-[#9A6700]',
  },
  DISCONNECTED: {
    label: 'Disconnected',
    icon: XCircle,
    iconWrap: 'bg-[#FFF0EE] text-[#C9372C]',
    pill: 'bg-[#FFF0EE] text-[#C9372C]',
    dot: 'bg-[#C9372C]',
    text: 'text-[#C9372C]',
  },
  NOT_CONFIGURED: {
    label: 'Not Configured',
    icon: CircleSlash,
    iconWrap: 'bg-gray-100 text-gray-500',
    pill: 'bg-gray-100 text-gray-500',
    dot: 'bg-gray-400',
    text: 'text-gray-500',
  },
};

function describeStatus(status: ConnectionStatus, projectLabel: string): string {
  switch (status) {
    case 'CONNECTED':
      return `${projectLabel} can currently communicate with the configured SaatMenu service.`;
    case 'DEGRADED':
      return 'SaatMenu is reachable, but recent checks show a slower or partially degraded connection.';
    case 'DISCONNECTED':
      return `${projectLabel} could not reach the configured SaatMenu service on the last check.`;
    case 'NOT_CONFIGURED':
    default:
      return 'SaatMenu integration has not been configured for this workspace yet.';
  }
}

function timeAgo(isoDate?: string | null): string {
  if (!isoDate) return 'Never';

  const seconds = Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function formatMs(value?: number | null): string {
  return value === null || value === undefined ? '—' : `${value} ms`;
}

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200/80', className)} />;
}

function PanelCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="border-saat-border overflow-hidden rounded-[11px] border bg-white">
      <div className="flex items-start justify-between gap-3 border-b border-[#EDF0F4] px-[17px] py-[15px]">
        <div>
          <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
          {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="border-saat-border rounded-[11px] border bg-white p-[17px]">
      <div className="text-saat-muted text-xs font-bold">{label}</div>
      <div className="text-saat-ink mt-[8px] text-[24px] font-semibold tracking-tight">{value}</div>
      <div className="mt-[4px] text-[10px] text-[#8792A4]">{hint}</div>
    </div>
  );
}

function ResultPill({ log }: { log: IntegrationLog }) {
  const isSuccess = log.result === 'SUCCESS';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold',
        isSuccess ? 'bg-[#EAF8F1] text-[#16865C]' : 'bg-[#FFF0EE] text-[#C9372C]',
      )}
    >
      <span className={cn('size-1.5 rounded-full', isSuccess ? 'bg-[#23A36D]' : 'bg-[#C9372C]')} />
      {log.connectionStatus
        ? STATUS_META[log.connectionStatus].label
        : isSuccess
          ? 'Success'
          : 'Failure'}
    </span>
  );
}

function ContentError({ onRetry, isRetrying }: { onRetry: () => void; isRetrying: boolean }) {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <div className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <TriangleAlert className="size-5" />
        </div>
        <h2 className="text-saat-ink text-lg font-semibold">
          Couldn&apos;t load integration status
        </h2>
        <p className="text-saat-muted text-sm">Check that the API is running and try again.</p>
        <Button variant="outline" onClick={onRetry} disabled={isRetrying}>
          <RefreshCw className="size-4" />
          Retry
        </Button>
      </div>
    </div>
  );
}

export function IntegrationStatusContent({ slug }: { slug: 'water' | 'wash' }) {
  const project = PROJECTS[slug];
  const projectCode = project.code;
  const [logsPage, setLogsPage] = useState(1);

  const { summaryLogs, logs, config, testConnection, isLoading, isError, refreshAll } =
    useIntegrationStatus(projectCode, logsPage);

  if (isLoading) {
    return (
      <div>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-3 w-72" />
          </div>
        </div>
        <div className="mb-4 grid grid-cols-1 gap-[18px] lg:grid-cols-[1.25fr_.75fr]">
          <Skeleton className="h-[140px]" />
          <Skeleton className="h-[140px]" />
        </div>
        <div className="mb-4 grid grid-cols-1 gap-[13px] sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-[95px]" />
          ))}
        </div>
        <Skeleton className="h-[260px]" />
      </div>
    );
  }

  if (isError) {
    return <ContentError onRetry={refreshAll} isRetrying={logs.isFetching} />;
  }

  const configData = config.data;
  const summaryRecords = summaryLogs.data?.data ?? [];
  const records = logs.data?.data ?? [];
  const totalLogs = logs.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalLogs / LOGS_LIMIT));

  const heroStatus: ConnectionStatus = configData
    ? configData.latestConnectionStatus
    : 'NOT_CONFIGURED';
  const heroMeta = STATUS_META[heroStatus];
  const HeroIcon = heroMeta.icon;

  const healthData = testConnection.data;
  const lastCheckedAt = healthData?.lastChecked ?? configData?.lastCheckedAt ?? null;

  const lastSuccess = summaryRecords.find((log) => log.result === 'SUCCESS');
  const lastFailure = summaryRecords.find((log) => log.result === 'FAILURE');
  const successCount = summaryRecords.filter((log) => log.result === 'SUCCESS').length;
  const successRate = summaryRecords.length
    ? `${Math.round((successCount / summaryRecords.length) * 1000) / 10}%`
    : '—';
  const responseSamples = summaryRecords
    .map((log) => log.responseTimeMs)
    .filter((value): value is number => value !== null);
  const avgResponse = responseSamples.length
    ? formatMs(
        Math.round(responseSamples.reduce((sum, value) => sum + value, 0) / responseSamples.length),
      )
    : '—';
  const sampleHint =
    summaryRecords.length > 0
      ? `Based on last ${summaryRecords.length} recorded checks`
      : 'No checks recorded yet';

  return (
    <div>
      <header className="mb-5 flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-saat-ink text-[25px] font-semibold">Integration Status</h1>
            <span
              className={cn(
                'border-saat-border inline-flex items-center gap-1.5 rounded-full border bg-white px-2 py-1 text-xs',
              )}
            >
              <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
              {project.label}
            </span>
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Monitor the connection between SAAT Admin and SaatMenu.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            className="h-10 gap-2"
            onClick={refreshAll}
            disabled={logs.isFetching}
          >
            <RefreshCw className={cn('size-4', logs.isFetching && 'animate-spin')} />
            Refresh
          </Button>
          <Button
            className="h-10 gap-2"
            onClick={() => testConnection.mutate()}
            disabled={testConnection.isPending}
          >
            <Zap className={cn('size-4', testConnection.isPending && 'animate-pulse')} />
            {testConnection.isPending ? 'Testing…' : 'Test Connection'}
          </Button>
        </div>
      </header>

      <section className="mb-4 grid grid-cols-1 gap-[18px] lg:grid-cols-[1.25fr_.75fr]">
        <article className="border-saat-border flex items-center gap-[18px] rounded-[11px] border bg-white p-[22px]">
          <div
            className={cn(
              'grid size-[62px] shrink-0 place-items-center rounded-2xl',
              heroMeta.iconWrap,
            )}
          >
            <HeroIcon className="size-[30px]" />
          </div>
          <div className="flex-1">
            <div className="text-saat-muted text-[10px] font-bold tracking-[0.05em] uppercase">
              Current SaatMenu Connection
            </div>
            <div
              className={cn('mt-[5px] text-[24px] font-extrabold tracking-tight', heroMeta.text)}
            >
              {heroMeta.label}
            </div>
            <p className="text-saat-muted mt-[5px] text-[10px] leading-relaxed">
              {describeStatus(heroStatus, project.label)}
            </p>
            <span
              className={cn(
                'mt-[11px] inline-flex items-center gap-1.5 rounded-full px-2 py-[5px] text-[9px] font-extrabold',
                heroMeta.pill,
              )}
            >
              <span className={cn('size-[7px] rounded-full', heroMeta.dot)} />
              {heroMeta.label.toUpperCase()}
            </span>
          </div>
        </article>

        <article className="border-saat-border rounded-[11px] border bg-white p-[18px]">
          <div className="text-saat-ink text-xs font-semibold">Latest Health Check</div>
          {[
            { label: 'Checked', value: timeAgo(lastCheckedAt) },
            { label: 'Response Time', value: formatMs(healthData?.responseTimeMs) },
            { label: 'Provider', value: healthData?.provider ?? 'SaatMenu' },
            {
              label: 'Status Message',
              value: healthData?.message ?? 'Click "Test Connection" to run a live check.',
            },
          ].map((row) => (
            <div
              key={row.label}
              className="flex justify-between gap-3 border-b border-[#EDF0F4] py-[11px] text-[10px] last:border-0"
            >
              <span className="text-saat-muted">{row.label}</span>
              <strong className="text-[#344054]">{row.value}</strong>
            </div>
          ))}
        </article>
      </section>

      <section className="mb-4 grid grid-cols-1 gap-[13px] sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Last Successful Check"
          value={lastSuccess ? timeAgo(lastSuccess.createdAt) : '—'}
          hint={sampleHint}
        />
        <StatCard
          label="Last Failed Check"
          value={lastFailure ? timeAgo(lastFailure.createdAt) : 'None'}
          hint={sampleHint}
        />
        <StatCard label="Successful Checks" value={successRate} hint={sampleHint} />
        <StatCard label="Average Response" value={avgResponse} hint={sampleHint} />
      </section>

      <section className="mb-4 grid grid-cols-1 gap-[18px] lg:grid-cols-[1.15fr_.85fr]">
        <PanelCard
          title="Recent Connection Checks"
          subtitle="Latest connection-test activity for the selected workspace."
        >
          {summaryRecords.length === 0 ? (
            <div className="text-saat-muted px-[18px] py-10 text-center text-xs">
              No connection checks have been recorded for this workspace yet.
            </div>
          ) : (
            <div className="p-[18px]">
              {summaryRecords.slice(0, 5).map((log, index) => {
                const isSuccess = log.result === 'SUCCESS';
                return (
                  <div
                    key={log.id}
                    className={cn(
                      'grid grid-cols-[28px_1fr_auto] items-start gap-[11px] py-3',
                      index < Math.min(summaryRecords.length, 5) - 1 && 'border-b border-[#EDF0F4]',
                    )}
                  >
                    <div
                      className={cn(
                        'grid size-7 place-items-center rounded-lg',
                        isSuccess ? 'bg-[#EAF8F1] text-[#16865C]' : 'bg-[#FFF6E5] text-[#9A6700]',
                      )}
                    >
                      {isSuccess ? (
                        <CheckCircle2 className="size-3.5" />
                      ) : (
                        <AlertTriangle className="size-3.5" />
                      )}
                    </div>
                    <div>
                      <strong className="block text-[10px] text-[#344054]">
                        {log.operation.replace(/_/g, ' ')}
                      </strong>
                      <span className="text-saat-muted mt-[3px] block text-[9px] leading-relaxed">
                        {log.message ??
                          (isSuccess ? 'Request completed successfully.' : 'Request failed.')}
                      </span>
                    </div>
                    <div className="text-[9px] whitespace-nowrap text-[#8A96A8]">
                      {timeAgo(log.createdAt)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </PanelCard>

        <PanelCard
          title="Connection Configuration"
          subtitle="Safe overview of the active integration configuration."
        >
          {configData ? (
            <div className="p-[18px]">
              {[
                { label: 'Workspace', value: project.label },
                { label: 'Service', value: 'SaatMenu API' },
                { label: 'Base URL', value: configData.apiBaseUrl },
                {
                  label: 'Credentials',
                  value: configData.hasApiKey ? 'Configured' : 'Not configured',
                },
                { label: 'Enabled', value: configData.isEnabled ? 'Yes' : 'No' },
                { label: 'Last Updated', value: timeAgo(configData.updatedAt) },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex justify-between gap-3 border-b border-[#EDF0F4] py-[11px] text-[10px] last:border-0"
                >
                  <span className="text-saat-muted">{row.label}</span>
                  <strong className="max-w-[60%] truncate text-right text-[#344054]">
                    {row.value}
                  </strong>
                </div>
              ))}
              <Link
                href={`/admin/${slug}/settings/saatmenu`}
                className={cn(buttonVariants({ variant: 'outline' }), 'mt-[14px] h-10 w-full')}
              >
                Open SaatMenu Settings
              </Link>
            </div>
          ) : (
            <div className="px-[18px] py-10 text-center">
              <p className="text-saat-muted text-xs">
                SaatMenu settings have not been configured for this workspace yet.
              </p>
              <Link
                href={`/admin/${slug}/settings/saatmenu`}
                className={cn(buttonVariants(), 'mt-4 h-10')}
              >
                Configure SaatMenu Settings
              </Link>
            </div>
          )}
        </PanelCard>
      </section>

      <PanelCard
        title="Integration Check History"
        subtitle="Recent test results with safe, admin-friendly error information."
        action={
          <span className="text-saat-muted text-[9px]">
            {totalLogs} total record{totalLogs === 1 ? '' : 's'}
          </span>
        }
      >
        {records.length === 0 ? (
          <div className="text-saat-muted px-[18px] py-10 text-center text-xs">
            No integration checks have been recorded for this workspace yet.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse">
                <thead>
                  <tr>
                    {['Time', 'Result', 'Response', 'Duration', 'Message'].map((heading) => (
                      <th
                        key={heading}
                        className="border-saat-border border-b bg-[#FBFCFE] px-[13px] py-[10px] text-left text-[9px] font-semibold tracking-[0.05em] text-[#7D8899] uppercase"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {records.map((log) => (
                    <tr key={log.id} className="border-b border-[#EDF0F4] last:border-0">
                      <td className="px-[13px] py-3 text-[10px] whitespace-nowrap text-[#526176]">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-[13px] py-3">
                        <ResultPill log={log} />
                      </td>
                      <td className="px-[13px] py-3 text-[10px] text-[#526176]">
                        {log.httpStatus ?? '—'}
                      </td>
                      <td className="px-[13px] py-3 text-[10px] whitespace-nowrap text-[#526176]">
                        {formatMs(log.responseTimeMs)}
                      </td>
                      <td className="px-[13px] py-3 text-[10px] text-[#526176]">
                        {log.message ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="text-saat-muted flex h-[55px] items-center justify-between border-t border-gray-100 px-3.5 text-[10px]">
                <span>
                  Page {logsPage} of {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={logsPage <= 1}
                    onClick={() => setLogsPage((p) => p - 1)}
                    className="border-saat-border grid h-[29px] place-items-center rounded-lg border bg-white px-3 text-[10px] text-[#5F6D82] disabled:opacity-40"
                  >
                    ‹ Prev
                  </button>
                  <button
                    type="button"
                    disabled={logsPage >= totalPages}
                    onClick={() => setLogsPage((p) => p + 1)}
                    className="border-saat-border grid h-[29px] place-items-center rounded-lg border bg-white px-3 text-[10px] text-[#5F6D82] disabled:opacity-40"
                  >
                    Next ›
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </PanelCard>
    </div>
  );
}
