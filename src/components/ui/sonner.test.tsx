import { act, render, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { Toaster } from './sonner';

beforeAll(() => {
  // jsdom doesn't implement matchMedia; Sonner uses it to detect the
  // system color scheme when no explicit theme is set.
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Toaster', () => {
  it('enables richColors so toast.success() actually renders with distinct coloring', async () => {
    render(<Toaster />);

    // The [data-sonner-toaster] element (an <ol>, carrying the style prop)
    // only mounts inside Sonner's <section> landmark once a toast exists.
    act(() => {
      toast('trigger toaster mount');
    });

    const toaster = await waitFor(() => {
      const el = document.querySelector('[data-sonner-toaster]');
      if (!el) throw new Error('toaster container not mounted yet');
      return el;
    });

    // This app's own status palette (matching integration-status-content.tsx
    // and the realtime status badge), fed into the CSS variable names
    // Sonner's richColors mode reads — not Sonner's generic defaults.
    expect(toaster).toHaveStyle({
      '--success-bg': '#EAF8F1',
      '--success-text': '#16865C',
      '--success-border': '#B7E4CE',
    });
  });

  it('marks a triggered success toast with the rich-colors + success-type attributes richColors relies on', async () => {
    render(<Toaster />);

    act(() => {
      toast.success('Test success message');
    });

    const toastEl = await waitFor(() => {
      const el = document.querySelector('[data-sonner-toast]');
      if (!el) throw new Error('toast not rendered yet');
      return el;
    });

    expect(toastEl).toHaveAttribute('data-rich-colors', 'true');
    expect(toastEl).toHaveAttribute('data-type', 'success');
  });
});
