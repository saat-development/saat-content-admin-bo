'use client';

import { cn } from '@/lib/utils';
import type { LanguageUsage } from '../types';

interface LanguageUsageProps {
  languages: LanguageUsage[];
  title?: string;
  subtitle?: string;
  className?: string;
}

export function LanguageUsage({
  languages,
  title = 'Language Usage',
  subtitle = 'Distribution of tracked sessions by selected site language.',
  className,
}: LanguageUsageProps) {
  if (!languages || languages.length === 0) {
    return (
      <div className={cn('border-saat-border rounded-[11px] border bg-white', className)}>
        <div className="border-saat-border border-b bg-[#FBFCFE] px-[18px] py-[16px]">
          <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
          {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
        </div>
        <div className="text-saat-muted flex h-48 items-center justify-center text-xs">
          No language data available for the selected period.
        </div>
      </div>
    );
  }

  const getLanguageDotColor = (code: string): string => {
    switch (code.toLowerCase()) {
      case 'km':
      case 'khmer':
        return '#00B8D9';
      default:
        return '#0052CC';
    }
  };

  return (
    <div className={cn('border-saat-border rounded-[11px] border bg-white', className)}>
      <div className="border-saat-border border-b bg-[#FBFCFE] px-[18px] py-[16px]">
        <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
        {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
      </div>

      <div className="p-[18px]">
        <div className="space-y-0 divide-y divide-[#EDF0F4]">
          {languages.map((lang) => (
            <div
              key={lang.code}
              className={cn(
                'flex items-center justify-between gap-10 px-[12px] py-3',
                'last:border-0',
              )}
            >
              <div className="flex items-center gap-9">
                <span
                  className="lang-dot size-[9px] rounded-full"
                  style={{ background: getLanguageDotColor(lang.code) }}
                />
                <strong className="text-saat-ink text-[10px]">{lang.name}</strong>
              </div>
              <span className="text-saat-muted shrink-0 text-[10px]">{lang.sharePercent}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
