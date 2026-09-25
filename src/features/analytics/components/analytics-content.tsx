'use client';

import { Download, RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { PROJECTS } from '@/lib/projects';

import { useProjectAnalytics } from '../hooks/use-analytics';
import { useRealtimeAnalytics } from '../hooks/use-realtime-analytics';
import { StatCard, KpiStatCard } from './stat-card';
import { TrafficChart } from './traffic-chart';
import { TopPages } from './top-pages';
import { TopContentEvents } from './top-content-events';
import { LanguageUsage } from './language-usage';
import { AnalyticsHealth } from './analytics-health';

import {
  Skeleton,
  StatSkeleton,
  CardSkeleton,
  LanguageSkeleton,
  HealthSkeleton,
} from './skeletons';

import type { AnalyticsDateRange } from '../types';

const DATE_RANGE_OPTIONS: { value: AnalyticsDateRange; label: string }[] = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

const REALTIME_STATUS_META: Record<
  'connecting' | 'connected' | 'disconnected',
  { label: string; pill: string; dot: string }
> = {
  connecting: {
    label: 'Connecting…',
    pill: 'bg-gray-100 text-gray-500',
    dot: 'bg-gray-400',
  },
  connected: {
    label: 'Live',
    pill: 'bg-[#EAF8F1] text-[#16865C]',
    dot: 'bg-[#23A36D]',
  },
  disconnected: {
    label: 'Offline',
    pill: 'bg-[#FFF0EE] text-[#C9372C]',
    dot: 'bg-[#C9372C]',
  },
};

function RealtimeStatusBadge({ status }: { status: 'connecting' | 'connected' | 'disconnected' }) {
  const meta = REALTIME_STATUS_META[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold',
        meta.pill,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.dot)} />
      {meta.label}
    </span>
  );
}

export function AnalyticsContent({ slug }: { slug: 'water' | 'wash' }) {
  const project = PROJECTS[slug];
  const projectCode = project.code as 'WATER' | 'WASH';

  const {
    dateRange,
    setDateRange,
    dashboard,
    exportReport,
    isExporting,
    exportError,
    isExportSuccessful,
  } = useProjectAnalytics(projectCode);

  const { data, isLoading, isError, refetch, isFetching } = dashboard;
  const { status: realtimeStatus } = useRealtimeAnalytics(projectCode);

  const handleExport = (format: 'csv' | 'json' = 'csv') => {
    exportReport(format);
  };

  if (isLoading) {
    return (
      <div>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="text-saat-ink text-[25px] font-semibold">Analytics</span>
              <span
                className={cn(
                  'border-saat-border inline-flex items-center gap-1.5 rounded-full border bg-white px-2 py-1 text-xs',
                  'border-[#DFE1E6]',
                )}
              >
                <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
                {project.label}
              </span>
            </div>
            <Skeleton className="h-3 w-56" />
          </div>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-[13px] sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <StatSkeleton key={i} />
          ))}
        </div>

        <div className="mb-4 grid grid-cols-1 gap-[18px] lg:grid-cols-[1.5fr_1fr]">
          <CardSkeleton />
          <CardSkeleton />
        </div>

        <CardSkeleton />
        <CardSkeleton />

        <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
          <LanguageSkeleton />
          <HealthSkeleton />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex max-w-md flex-col items-center gap-3 text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle className="size-5" />
          </div>
          <h2 className="text-saat-ink text-lg font-semibold">Couldn&apos;t load analytics</h2>
          <p className="text-saat-muted text-sm">Check that the API is running and try again.</p>
          <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className="mr-2 size-4" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const { overview, traffic, topPages, topEvents, languageUsage, health } = data;

  return (
    <div>
      <header className="mb-5 flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div className="flex-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-saat-ink text-[25px] font-semibold">Analytics</h1>
            <span
              className={cn(
                'border-saat-border inline-flex items-center gap-1.5 rounded-full border bg-white px-2 py-1 text-xs',
                'border-[#DFE1E6]',
              )}
            >
              <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
              {project.label}
            </span>
            <RealtimeStatusBadge status={realtimeStatus} />
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Basic website engagement overview for the {project.label} public site.
          </p>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Select
            value={dateRange}
            onValueChange={(value: AnalyticsDateRange | null) => value && setDateRange(value)}
          >
            <SelectTrigger className="h-[40px] w-full text-[11px] sm:w-[150px]">
              <SelectValue placeholder="Select range" />
            </SelectTrigger>
            <SelectContent>
              {DATE_RANGE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            onClick={() => handleExport('csv')}
            disabled={isExporting}
            className="h-[40px] flex-1 gap-2 sm:flex-none"
          >
            <Download className="size-4" />
            Export
          </Button>
        </div>
      </header>

      {isExportSuccessful && !isExporting && (
        <p className="mb-4 text-xs text-[#16865C]" role="status">
          Analytics export downloaded.
        </p>
      )}
      {exportError && (
        <p className="mb-4 text-xs text-[#C9372C]" role="alert">
          Couldn&apos;t export analytics. Please try again.
        </p>
      )}

      <section className="mb-4 grid grid-cols-1 gap-[13px] sm:grid-cols-2 lg:grid-cols-4">
        <KpiStatCard
          label="Page Views"
          value={overview.pageViews.value}
          previousValue={overview.pageViews.previousValue}
          changePercent={overview.pageViews.changePercent}
          trend={overview.pageViews.trend}
          hint="Total page views"
        />
        <KpiStatCard
          label="Visitors"
          value={overview.visitors.value}
          previousValue={overview.visitors.previousValue}
          changePercent={overview.visitors.changePercent}
          trend={overview.visitors.trend}
          hint="Unique visitors"
        />
        <KpiStatCard
          label="CTA Clicks"
          value={overview.ctaClicks.value}
          previousValue={overview.ctaClicks.previousValue}
          changePercent={overview.ctaClicks.changePercent}
          trend={overview.ctaClicks.trend}
          hint="Call-to-action clicks"
        />
        <StatCard
          label="Top Language"
          value={overview.topLanguage.name}
          trend="neutral"
          trendLabel={`${overview.topLanguage.sharePercent}% of tracked sessions`}
          hint={overview.topLanguage.code}
        />
      </section>

      <section className="mb-4 grid grid-cols-1 gap-[18px] lg:grid-cols-[1.5fr_1fr]">
        <TrafficChart
          data={traffic.points}
          title="Website Traffic"
          subtitle="Page views during the selected period."
        />
        <TopPages pages={topPages.pages} title="Top Pages" subtitle="Most visited public pages." />
      </section>

      <section className="mb-4">
        <TopContentEvents
          events={topEvents.events}
          title="Top Content Events"
          subtitle="Basic tracked actions that help understand public website engagement."
        />
      </section>

      <section className="mb-4 grid grid-cols-1 gap-[18px] lg:grid-cols-2">
        <LanguageUsage
          languages={languageUsage.languages}
          title="Language Usage"
          subtitle="Distribution of tracked sessions by selected site language."
        />
        <AnalyticsHealth
          health={health}
          title="Analytics Health"
          subtitle="Current tracking status for the selected site."
        />
      </section>
    </div>
  );
}
