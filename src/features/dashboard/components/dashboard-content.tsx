'use client';

import { RefreshCw, TriangleAlert } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PROJECTS } from '@/lib/projects';
import { cn } from '@/lib/utils';

import { useDashboardData } from '../hooks/use-dashboard-data';

const STATUS_ROWS = [
  { key: 'draft', label: 'Draft' },
  { key: 'published', label: 'Published' },
  { key: 'hidden', label: 'Hidden' },
  { key: 'archived', label: 'Archived' },
];

const ACTION_LABELS: Record<string, string> = {
  SECTION_CREATED: 'Created section',
  SECTION_UPDATED: 'Updated CMS section',
  SECTION_PUBLISHED: 'Published CMS section',
  SECTION_HIDDEN: 'Hidden CMS section',
  SECTION_ARCHIVED: 'Archived CMS section',
  SECTION_REORDERED: 'Reordered CMS sections',
  MEDIA_UPLOADED: 'Uploaded media',
  MEDIA_UPDATED: 'Updated media',
  MEDIA_DELETED: 'Deleted media',
  SITE_SETTINGS_UPDATED: 'Updated site settings',
  PROFILE_UPDATED: 'Updated profile',
  LOGIN: 'Signed in',
  LOGOUT: 'Signed out',
  PASSWORD_CHANGED: 'Changed password',
};

const ENTITY_LABELS: Record<string, string> = {
  CMS_SECTION: 'CMS Section',
  MEDIA_ASSET: 'Media',
  SITE_SETTING: 'Site Settings',
  USER: 'User',
};

function describeAction(log: { action: string }): string {
  return ACTION_LABELS[log.action] ?? log.action.replace(/_/g, ' ').toLowerCase();
}

function timeAgo(isoDate: string): string {
  const seconds = Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000);

  if (seconds < 60) return 'Just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  return `${Math.floor(hours / 24)}d ago`;
}

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200/80', className)} />;
}

function PanelCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-saat-border overflow-hidden rounded-[11px] border bg-white">
      <div className="border-b border-[#EDF0F4] px-[17px] py-[15px]">
        <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
        {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function StatCard({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="border-saat-border rounded-[11px] border bg-white p-[17px]">
      <div className="text-saat-muted text-xs font-bold">{label}</div>
      <div className="text-saat-ink mt-[11px] text-[27px] font-semibold">
        {value === -1 ? '—' : value}
      </div>
      <div className="mt-[3px] text-[10px] text-[#8792A4]">{hint}</div>
    </div>
  );
}

function DashboardError({ onRetry, isRetrying }: { onRetry: () => void; isRetrying: boolean }) {
  return (
    <div className="flex min-h-full items-center justify-center py-24">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <div className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <TriangleAlert className="size-5" />
        </div>
        <h2 className="text-saat-ink text-lg font-semibold">Couldn&apos;t load the dashboard</h2>
        <p className="text-saat-muted text-sm">Check that the API is running and try again.</p>
        <Button variant="outline" onClick={onRetry} disabled={isRetrying}>
          <RefreshCw className="size-4" />
          Retry
        </Button>
      </div>
    </div>
  );
}

export function DashboardContent({ slug }: { slug: string }) {
  const project = PROJECTS[slug as 'water' | 'wash'];
  const { data, isLoading, isError, refetch, isFetching } = useDashboardData(project.code);

  if (isLoading) {
    return (
      <div>
        <div className="mb-5 flex items-start justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-[13px] sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="border-saat-border rounded-[11px] border bg-white p-[17px]">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-3 h-7 w-14" />
              <Skeleton className="mt-2 h-2.5 w-32" />
            </div>
          ))}
        </div>

        <div className="border-saat-border mb-4 rounded-[11px] border bg-white p-[17px]">
          <Skeleton className="h-4 w-32" />
          <div className="mt-4 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return <DashboardError onRetry={() => void refetch()} isRetrying={isFetching} />;
  }

  return (
    <div>
      {data.auditError && !data.auditDisabled && (
        <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <TriangleAlert className="size-4 shrink-0 text-amber-500" />
          <span>
            Activity data failed to load.{' '}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => void refetch()}
            >
              Retry
            </button>
          </span>
        </div>
      )}

      <header className="mb-5 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center">
            <h1 className="text-saat-ink text-[25px] font-semibold">Dashboard</h1>
            <span className="border-saat-border ml-2.5 inline-flex items-center gap-1.5 rounded-full border bg-white px-2 py-1 text-xs">
              <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
              {project.label}
            </span>
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Overview of your {project.label} workspace.
          </p>
        </div>
      </header>

      <section className="mb-4 grid grid-cols-1 gap-[13px] sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="CMS Sections"
          value={data.sectionStats.total}
          hint="Total content sections"
        />
        <StatCard
          label="Published"
          value={data.sectionStats.published}
          hint="Published CMS sections"
        />
        <StatCard
          label="Media Assets"
          value={data.mediaAssetCount}
          hint="Images and uploaded media"
        />
        <StatCard
          label="Recent Actions"
          value={data.auditDisabled || data.auditError ? -1 : data.actionsToday}
          hint="Admin actions today"
        />
      </section>

      <section className="mb-4">
        <PanelCard title="Content Status" subtitle="CMS status for this workspace.">
          <table className="w-full border-collapse">
            <tbody>
              {STATUS_ROWS.map((row) => (
                <tr key={row.key} className="border-b border-[#EDF0F4] last:border-0">
                  <td className="px-[12px] py-[11px] text-xs text-[#44546F]">{row.label}</td>
                  <td className="px-[12px] py-[11px] text-right">
                    <b className="text-saat-ink text-xs">
                      {data.sectionStats[row.key as keyof typeof data.sectionStats]}
                    </b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </PanelCard>
      </section>

      <PanelCard title="Recent Activity" subtitle="Latest administrator actions.">
        {data.auditDisabled ? (
          <div className="text-saat-muted px-[17px] py-8 text-center text-xs">
            Activity tracking is not enabled yet.
          </div>
        ) : data.auditError ? (
          <div className="text-saat-muted px-[17px] py-8 text-center text-xs">
            Failed to load activity data.{' '}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => void refetch()}
            >
              Retry
            </button>
          </div>
        ) : data.recentActivity.length === 0 ? (
          <div className="text-saat-muted px-[17px] py-8 text-center text-xs">
            No recent activity for this workspace yet.
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {['Action', 'Type', 'Admin', 'Time'].map((heading) => (
                  <th
                    key={heading}
                    className="border-saat-border border-b bg-[#FBFCFE] px-[12px] py-[10px] text-left text-[10px] font-semibold tracking-[0.05em] text-[#818C9C] uppercase"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.recentActivity.map((log) => (
                <tr key={log.id} className="border-b border-[#EDF0F4] last:border-0">
                  <td className="px-[12px] py-[11px] text-xs font-medium text-[#44546F]">
                    {describeAction(log)}
                  </td>
                  <td className="px-[12px] py-[11px] text-xs text-[#44546F]">
                    {ENTITY_LABELS[log.entityType] ?? log.entityType}
                  </td>
                  <td className="px-[12px] py-[11px] text-xs text-[#44546F]">
                    {log.actor?.fullName ?? 'System'}
                  </td>
                  <td className="px-[12px] py-[11px] text-right text-xs text-[#44546F]">
                    {timeAgo(log.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </PanelCard>
    </div>
  );
}
