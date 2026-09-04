'use client';

import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200/80', className)} />;
}

export function StatSkeleton() {
  return (
    <div className="border-saat-border rounded-[11px] border bg-white p-[17px]">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-7 w-14" />
      <Skeleton className="mt-2 h-2.5 w-32" />
    </div>
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('border-saat-border rounded-[11px] border bg-white', className)}>
      <Skeleton className="mx-[16px] mt-[16px] h-4 w-32" />
      <Skeleton className="mx-[16px] mt-[16px] mb-[16px] h-[235px]" />
    </div>
  );
}

export function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="border-saat-border overflow-hidden rounded-[11px] border bg-white">
      <div className="border-saat-border border-b bg-[#FBFCFE] px-[16px] py-[16px]">
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="divide-y divide-[#EDF0F4]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="px-[13px] py-[12px]">
            <div className="flex gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LanguageSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="border-saat-border rounded-[11px] border bg-white">
      <div className="border-saat-border border-b bg-[#FBFCFE] px-[18px] py-[16px]">
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="space-y-4 p-[18px]">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-10 border-b border-[#EDF0F4] px-[12px] py-3 last:border-0"
          >
            <div className="flex items-center gap-9">
              <Skeleton className="h-2 w-2 rounded-full" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="h-4 w-12" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function HealthSkeleton() {
  return (
    <div className="border-saat-border rounded-[11px] border bg-white">
      <div className="border-saat-border border-b bg-[#FBFCFE] px-[18px] py-[16px]">
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="space-y-4 p-[18px]">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-10 border-b border-[#EDF0F4] px-[12px] py-3 last:border-0"
          >
            <div className="flex items-center gap-9">
              <Skeleton className="h-2 w-2 rounded-full" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
