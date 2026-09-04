'use client';

import { cn } from '@/lib/utils';
import type { AnalyticsHealth } from '../types';

interface AnalyticsHealthProps {
  health: AnalyticsHealth;
  title?: string;
  subtitle?: string;
  className?: string;
}

function timeAgo(isoDate?: string): string {
  if (!isoDate) return 'Unknown';

  const seconds = Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000);

  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function getStatusColor(status: AnalyticsHealth['trackingStatus']): string {
  switch (status) {
    case 'active':
      return '#23A36D';
    case 'delayed':
      return '#B7791F';
    case 'inactive':
      return '#98A2B3';
    case 'unavailable':
      return '#C9372C';
    default:
      return '#98A2B3';
  }
}

function getStatusLabel(status: AnalyticsHealth['trackingStatus']): string {
  switch (status) {
    case 'active':
      return 'Active';
    case 'delayed':
      return 'Delayed';
    case 'inactive':
      return 'Inactive';
    case 'unavailable':
      return 'Unavailable';
    default:
      return 'Unknown';
  }
}

export function AnalyticsHealth({
  health,
  title = 'Analytics Health',
  subtitle = 'Tracking summary.',
  className,
}: AnalyticsHealthProps) {
  return (
    <div className={cn('border-saat-border rounded-[11px] border bg-white', className)}>
      <div className="border-saat-border border-b bg-[#FBFCFE] px-[18px] py-[16px]">
        <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
        {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
      </div>

      <div className="p-[18px]">
        <div className="space-y-0 divide-y divide-[#EDF0F4]">
          <div className="flex items-center justify-between gap-10 border-b border-[#EDF0F4] px-[12px] py-3">
            <div className="flex items-center gap-9">
              <span
                className="lang-dot size-[9px] rounded-full"
                style={{ background: getStatusColor(health.trackingStatus) }}
              />
              <strong className="text-saat-ink text-[10px]">Tracking Status</strong>
            </div>
            <span className="text-saat-muted shrink-0 text-[10px]">
              {getStatusLabel(health.trackingStatus)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-10 px-[12px] py-3">
            <div className="flex items-center gap-9">
              <span
                className="lang-dot size-[9px] rounded-full"
                style={{ background: '#98A2B3' }}
              />
              <strong className="text-saat-ink text-[10px]">Last Event</strong>
            </div>
            <span className="text-saat-muted shrink-0 text-[10px]">
              {timeAgo(health.lastEventAt)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
