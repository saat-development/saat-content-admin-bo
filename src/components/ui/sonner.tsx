'use client';

import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from 'lucide-react';

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      className="toaster group"
      // Sonner's richColors is the mechanism that actually applies the
      // --success-bg/--success-text/etc. variables below — without it,
      // every toast falls back to --normal-bg regardless of variant. The
      // colors themselves are this app's own existing status palette
      // (already used for CONNECTED/DEGRADED/DISCONNECTED pills in
      // integration-status-content.tsx and the realtime "Live"/"Offline"
      // badge), not Sonner's generic defaults — chosen so a success toast
      // reads as the same "success" the rest of the app already uses,
      // instead of introducing a second, different green/red/amber set.
      richColors
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
          '--success-bg': '#EAF8F1',
          '--success-text': '#16865C',
          '--success-border': '#B7E4CE',
          '--error-bg': '#FFF0EE',
          '--error-text': '#C9372C',
          '--error-border': '#F8C9C2',
          '--warning-bg': '#FFF6E5',
          '--warning-text': '#9A6700',
          '--warning-border': '#F5DFA6',
          '--info-bg': '#EAF2FF',
          '--info-text': '#0052CC',
          '--info-border': '#C7DBFF',
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: 'cn-toast',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
