'use client';

import { cn } from '@/lib/utils';
import type { ContentEvent } from '../types';

interface TopContentEventsProps {
  events: ContentEvent[];
  title?: string;
  subtitle?: string;
  className?: string;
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

export function TopContentEvents({
  events,
  title = 'Top Content Events',
  subtitle = 'Basic tracked actions that help understand public website engagement.',
  className,
}: TopContentEventsProps) {
  if (!events || events.length === 0) {
    return (
      <div className={cn('border-saat-border rounded-[11px] border bg-white', className)}>
        <div className="border-saat-border border-b bg-[#FBFCFE] px-[18px] py-[16px]">
          <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
          {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
        </div>
        <div className="text-saat-muted flex h-48 items-center justify-center text-xs">
          No event data available for the selected period.
        </div>
      </div>
    );
  }

  return (
    <div className={cn('border-saat-border rounded-[11px] border bg-white', className)}>
      <div className="border-saat-border border-b bg-[#FBFCFE] px-[18px] py-[16px]">
        <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
        {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {['Event', 'Page', 'Count', 'Change', 'Last Seen'].map((heading) => (
                <th
                  key={heading}
                  className="border-saat-border border-b bg-[#FBFCFE] px-[13px] py-[10px] text-left text-[9px] font-semibold tracking-[0.05em] text-[#818C9C] uppercase"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((event, index) => (
              <tr
                key={`${event.event}-${event.page}-${index}`}
                className="border-b border-[#EDF0F4] last:border-0"
              >
                <td className="px-[13px] py-[12px] text-[10px]">
                  <span
                    className={cn(
                      'inline-flex rounded-full px-[7px] py-[4px] text-[9px] font-bold',
                      'bg-[#F0F2F5] text-[#667085]',
                    )}
                  >
                    {event.eventLabel || event.event}
                  </span>
                </td>
                <td className="px-[13px] py-[12px] text-[10px]">
                  <span className="page-name text-saat-ink font-bold">{event.page}</span>
                </td>
                <td className="text-saat-muted px-[13px] py-[12px] text-[10px]">
                  {event.count.toLocaleString()}
                </td>
                <td className="px-[13px] py-[12px] text-[10px]">
                  {event.changePercent !== undefined && (
                    <span
                      className={cn(
                        'font-bold',
                        event.changePercent > 0 ? 'text-[#16865C]' : 'text-[#C9372C]',
                      )}
                    >
                      {event.changePercent > 0 ? '+' : ''}
                      {event.changePercent}%
                    </span>
                  )}
                </td>
                <td className="text-saat-muted px-[13px] py-[12px] text-[10px]">
                  {timeAgo(event.lastSeenAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
