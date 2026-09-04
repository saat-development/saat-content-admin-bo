'use client';

import { cn } from '@/lib/utils';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { TrafficDataPoint } from '../types';

interface TrafficChartProps {
  data: TrafficDataPoint[];
  title?: string;
  subtitle?: string;
  className?: string;
}

const formatDateLabel = (dateStr: string | number | undefined): string => {
  if (!dateStr) return '';
  const date = new Date(String(dateStr));
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const formatTooltipValue = (value: number | undefined): [string, string] => {
  if (value === undefined) return ['0', 'Page Views'];
  return [value.toLocaleString(), 'Page Views'];
};

export function TrafficChart({
  data,
  title = 'Website Traffic',
  subtitle = 'Page views during the selected period.',
  className,
}: TrafficChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className={cn('border-saat-border rounded-[11px] border bg-white', className)}>
        <div className="border-saat-border border-b bg-[#FBFCFE] px-[18px] py-[16px]">
          <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
          {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
        </div>
        <div className="text-saat-muted flex h-[235px] items-center justify-center text-xs">
          No traffic data available for the selected period.
        </div>
      </div>
    );
  }

  const chartData = data.map((d) => ({
    ...d,
    formattedDate: formatDateLabel(d.date),
  }));

  const tickCount = Math.min(5, data.length);

  return (
    <div className={cn('border-saat-border rounded-[11px] border bg-white', className)}>
      <div className="border-saat-border flex items-start justify-between gap-12 border-b bg-[#FBFCFE] px-[18px] py-[16px]">
        <div>
          <h3 className="text-saat-ink text-sm font-semibold">{title}</h3>
          {subtitle && <p className="text-saat-muted mt-1 text-xs">{subtitle}</p>}
        </div>
        <span className="text-saat-muted mt-1 shrink-0 self-center text-[9px]">Page Views</span>
      </div>

      <div className="relative h-[235px] p-[18px_10px_22px_36px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 0, right: 10, left: 36, bottom: 22 }}>
            <defs>
              <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0052CC" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#0052CC" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              horizontal={true}
              vertical={false}
              strokeDasharray="3 3"
              stroke="#EDF0F4"
            />

            <XAxis
              dataKey="formattedDate"
              tick={{ fill: '#98A2B3', fontSize: 8 }}
              axisLine={false}
              tickLine={false}
              dy={4}
              tickCount={tickCount}
            />

            <YAxis
              tick={{ fill: '#98A2B3', fontSize: 8 }}
              axisLine={false}
              tickLine={false}
              dx={-12}
              tickCount={4}
              tickFormatter={(value) => (value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value)}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #DFE1E6',
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(16,24,40,0.08)',
                padding: '8px 12px',
              }}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              labelFormatter={formatDateLabel as any}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              formatter={formatTooltipValue as any}
            />

            <Area
              type="monotone"
              dataKey="views"
              stroke="#0052CC"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorViews)"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
