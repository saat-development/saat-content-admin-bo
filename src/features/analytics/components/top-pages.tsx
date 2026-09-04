'use client';

import { cn } from '@/lib/utils';
import type { TopPage } from '../types';

interface TopPagesProps {
  pages: TopPage[];
  title?: string;
  subtitle?: string;
  className?: string;
}

export function TopPages({
  pages,
  title = 'Top Pages',
  subtitle = 'Most visited public pages.',
  className,
}: TopPagesProps) {
  if (!pages || pages.length === 0) {
    return (
      <div className={cn('border-saat-border rounded-[11px] border bg-white', className)}>
        <div className="border-saat-border border-b bg-[#FBFCFE] px-[18px] py-[16px]">
          <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
          {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
        </div>
        <div className="text-saat-muted flex h-48 items-center justify-center text-xs">
          No page data available for the selected period.
        </div>
      </div>
    );
  }

  const maxViews = pages[0]?.views || 1;

  return (
    <div className={cn('border-saat-border rounded-[11px] border bg-white', className)}>
      <div className="border-saat-border border-b bg-[#FBFCFE] px-[18px] py-[16px]">
        <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
        {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
      </div>

      <div className="p-[18px]">
        <div className="space-y-[14px]">
          {pages.map((page) => {
            const percentage = maxViews > 0 ? Math.round((page.views / maxViews) * 100) : 0;
            return (
              <div key={page.path} className="bar-row">
                <div className="mb-[6px] flex justify-between gap-12 text-[10px]">
                  <strong className="text-saat-ink page-name max-w-[200px] truncate">
                    {page.name}
                  </strong>
                  <span className="text-saat-muted shrink-0">
                    {page.views.toLocaleString()} views
                  </span>
                </div>
                <div className="bar-track h-[7px] overflow-hidden rounded-full bg-[#EDF1F5]">
                  <div
                    className="bar-fill bg-saat-blue h-full rounded-full transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
