'use client';

import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

type Trend = 'up' | 'down' | 'neutral';

interface StatCardProps {
  label: string;
  value: number | string;
  hint?: string;
  changePercent?: number;
  trend?: Trend;
  trendLabel?: string;
}

function formatNumber(value: number): string {
  if (value >= 1000000) {
    return (value / 1000000).toFixed(1) + 'M';
  }
  if (value >= 1000) {
    return (value / 1000).toFixed(1) + 'K';
  }
  return value.toLocaleString();
}

export function StatCard({ label, value, hint, changePercent, trend, trendLabel }: StatCardProps) {
  const displayValue = typeof value === 'number' ? formatNumber(value) : value;
  const isPositive = trend === 'up';
  const isNegative = trend === 'down';

  return (
    <div className="border-saat-border rounded-[11px] border bg-white p-[17px]">
      <div className="text-saat-muted text-xs font-bold">{label}</div>
      <div className="text-saat-ink mt-[8px] text-[27px] font-semibold tracking-tight">
        {displayValue}
      </div>
      {(changePercent !== undefined || trendLabel) && (
        <div className="mt-[5px] flex items-center gap-1.5">
          {trend === 'up' && <TrendingUp className="size-3 text-[#16865C]" />}
          {trend === 'down' && <TrendingDown className="size-3 text-[#C9372C]" />}
          {trend === 'neutral' && <Minus className="size-3 text-[#7A8699]" />}
          <span
            className={cn(
              'text-[9px] font-bold',
              isPositive && 'text-[#16865C]',
              isNegative && 'text-[#C9372C]',
              trend === 'neutral' && 'text-[#7A8699]',
            )}
          >
            {changePercent !== undefined
              ? `${isPositive ? '↑' : isNegative ? '↓' : ''}${Math.abs(changePercent)}%`
              : ''}
            {trendLabel && (changePercent !== undefined ? ' ' : '') + trendLabel}
          </span>
        </div>
      )}
      {hint && <div className="mt-[3px] text-[10px] text-[#8792A4]">{hint}</div>}
    </div>
  );
}

interface KpiStatCardProps {
  label: string;
  value: number;
  previousValue?: number;
  changePercent?: number;
  trend?: Trend;
  hint?: string;
}

export function KpiStatCard({
  label,
  value,
  previousValue,
  changePercent,
  trend,
  hint,
}: KpiStatCardProps) {
  const computedChange =
    previousValue !== undefined && previousValue !== 0
      ? ((value - previousValue) / previousValue) * 100
      : changePercent;

  const computedTrend =
    trend ??
    (computedChange
      ? computedChange > 0
        ? 'up'
        : computedChange < 0
          ? 'down'
          : 'neutral'
      : undefined);

  return (
    <StatCard
      label={label}
      value={value}
      hint={hint}
      changePercent={computedChange ? Math.abs(computedChange) : undefined}
      trend={computedTrend}
      trendLabel={computedChange !== undefined ? 'vs previous period' : undefined}
    />
  );
}
