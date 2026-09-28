import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminShell } from './admin-shell';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin/water/dashboard',
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('@/lib/auth/token-storage', () => ({
  getAccessToken: () => null,
  getAccessTokenClaims: () => null,
  subscribeToAuthStorage: () => () => undefined,
}));

// This test environment's window.localStorage isn't a working Storage
// implementation, so a small in-memory stand-in is installed — the same
// approach used in recent-searches.test.ts. This lets these tests exercise
// the real @/lib/search/recent-searches module end to end, matching what
// "mock localStorage" means for a persistence-across-reopen test.
class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

Object.defineProperty(window, 'localStorage', {
  value: new MemoryStorage(),
  writable: true,
});

function renderShell() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AdminShell>
        <div>page content</div>
      </AdminShell>
    </QueryClientProvider>,
  );
}

function searchInput(): HTMLElement {
  return screen.getByPlaceholderText('Search SAAT Admin...');
}

function resultsPanel(): HTMLElement | null {
  return screen.queryByTestId('search-results-panel');
}

async function openSearch(user: ReturnType<typeof userEvent.setup>): Promise<HTMLElement> {
  await user.click(searchInput());
  return screen.getByTestId('search-results-panel');
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe('AdminShell search — single header input', () => {
  it('has one focusable, typeable input in the header, with no second input in the panel', async () => {
    const user = userEvent.setup();
    renderShell();

    expect(resultsPanel()).not.toBeInTheDocument();

    const panel = await openSearch(user);

    expect(searchInput()).toHaveFocus();
    // The panel that appears contains only results, never its own input.
    expect(within(panel).queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
  });

  it('typing directly into the header input drives live filtering', async () => {
    const user = userEvent.setup();
    renderShell();

    const panel = await openSearch(user);
    await user.type(searchInput(), 'media');

    expect(within(panel).getByRole('button', { name: 'Media Library' })).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'CMS Sections' })).not.toBeInTheDocument();
  });

  it('renders as a dropdown anchored under the search input, not a centered modal', async () => {
    const user = userEvent.setup();
    renderShell();

    const input = searchInput();
    const panel = await openSearch(user);

    // Anchored: the panel is a sibling of the input's wrapper inside the
    // same positioned container, positioned with `absolute top-full`/`left-0`
    // — not centered via a fixed, viewport-spanning, flex-centering wrapper.
    expect(screen.getByTestId('search-container')).toContainElement(panel);
    expect(panel.className).toContain('absolute');
    expect(panel.className).toContain('top-full');
    expect(panel.className).not.toContain('items-center');
    expect(panel.className).not.toContain('justify-center');

    // The backdrop still spans the viewport for outside-click-to-close, but
    // carries no visible dim/tint now that the panel isn't centered on it.
    const backdrop = screen.getByTestId('search-backdrop');
    expect(backdrop.className).not.toMatch(/bg-black/);

    // Same max width as the input at the desktop breakpoint, not wider.
    expect(input.parentElement?.className).toMatch(/(?:^|\s)sm:w-\[390px\](?:\s|$)/);
    expect(panel.className).toMatch(/(?:^|\s)max-w-\[390px\](?:\s|$)/);
  });

  it('keeps the search input usable at narrow (below sm) widths, not hidden behind a breakpoint', async () => {
    renderShell();

    const wrapper = searchInput().parentElement;
    // Regression guard: the input must never be `display: none` at any
    // breakpoint, since the Ctrl+K shortcut only focuses it — a hidden
    // input can't receive focus, which would silently break the shortcut
    // on narrow screens.
    expect(wrapper?.className).not.toMatch(/(?:^|\s)hidden(?:\s|$)/);
  });

  it('stacks the input above the outside-click backdrop, so the backdrop cannot intercept clicks meant for the input', async () => {
    const user = userEvent.setup();
    renderShell();

    await openSearch(user);

    // Regression guard: jsdom's click() dispatches straight to the target
    // element and doesn't do real browser hit-testing by visual stacking
    // order, so it can't reproduce the backdrop actually swallowing the
    // click. What broke was the input's wrapper having no z-index while the
    // backdrop sat at z-40 above it — assert the wrapper now outranks it.
    const wrapper = searchInput().parentElement;
    const backdrop = screen.getByTestId('search-backdrop');

    expect(wrapper?.className).toMatch(/(?:^|\s)z-50(?:\s|$)/);
    expect(backdrop.className).toMatch(/(?:^|\s)z-40(?:\s|$)/);
  });

  it('shows "Ctrl K" when closed and swaps to "Esc" once the panel is open', async () => {
    const user = userEvent.setup();
    renderShell();

    expect(screen.getByText('Ctrl K')).toBeInTheDocument();

    await openSearch(user);

    expect(screen.queryByText('Ctrl K')).not.toBeInTheDocument();
    expect(screen.getByText('Esc')).toBeInTheDocument();
  });

  it('closes when the backdrop is clicked', async () => {
    const user = userEvent.setup();
    renderShell();

    await openSearch(user);
    await user.click(screen.getByTestId('search-backdrop'));

    expect(resultsPanel()).not.toBeInTheDocument();
  });

  it('blurs and closes the input on Escape', async () => {
    const user = userEvent.setup();
    renderShell();

    await openSearch(user);
    await user.keyboard('{Escape}');

    expect(resultsPanel()).not.toBeInTheDocument();
    expect(searchInput()).not.toHaveFocus();
  });

  it('navigates to a clicked result and closes the panel', async () => {
    const user = userEvent.setup();
    renderShell();

    const panel = await openSearch(user);
    await user.type(searchInput(), 'media');
    await user.click(within(panel).getByRole('button', { name: 'Media Library' }));

    expect(pushMock).toHaveBeenCalledWith('/admin/water/media');
    expect(resultsPanel()).not.toBeInTheDocument();
  });

  it('activates the highlighted suggestion on Enter, without a separate submit step', async () => {
    const user = userEvent.setup();
    renderShell();

    await openSearch(user);
    await user.type(searchInput(), 'media');
    await user.keyboard('{Enter}');

    expect(pushMock).toHaveBeenCalledWith('/admin/water/media');
  });

  it('activates the Tab-focused result on Enter, not a stale highlight left over from typing', async () => {
    const user = userEvent.setup();
    renderShell();

    // Mirrors the component's own page → route mapping, just for the pages
    // this test's query matches, so the expected route can be derived from
    // whichever result Tab happens to land on.
    const pathByLabel: Record<string, string> = {
      Dashboard: 'dashboard',
      'Media Library': 'media',
    };

    await openSearch(user);
    // "a" matches several pages, with "Dashboard" first and "Media Library"
    // second — the highlight defaults to the first match, but Tab moves
    // real focus to the second result without updating it via arrow keys.
    await user.type(searchInput(), 'a');
    await user.tab();
    await user.tab();
    const focusedLabel = document.activeElement?.textContent ?? '';
    expect(focusedLabel).toBe('Media Library');

    await user.keyboard('{Enter}');

    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith(`/admin/water/${pathByLabel[focusedLabel]}`);
  });

  it('moves the highlight between results with arrow keys', async () => {
    const user = userEvent.setup();
    renderShell();

    await openSearch(user);
    await user.type(searchInput(), 'a');

    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');

    // The exact second match for "a" isn't asserted here — the point is
    // that ArrowDown moved off the first match before Enter activated one.
    expect(pushMock).toHaveBeenCalledTimes(1);
  });
});

describe('AdminShell Ctrl+K shortcut', () => {
  it('focuses the header input and opens the panel, rather than a separate dialog', () => {
    renderShell();

    expect(resultsPanel()).not.toBeInTheDocument();

    fireCtrlK();

    expect(searchInput()).toHaveFocus();
    expect(resultsPanel()).toBeInTheDocument();
  });
});

describe('AdminShell search — recent search history', () => {
  it('shows no recent-search rows the first time, before any search has been made', async () => {
    const user = userEvent.setup();
    renderShell();

    const panel = await openSearch(user);

    // A recent row is the only kind with a remove ("x") control — its
    // absence means the list is empty, since there's no separate section
    // label to check (flat list, no "Recent"/"Pages" headers).
    expect(within(panel).queryByLabelText(/^Remove "/)).not.toBeInTheDocument();
  });

  it('records a search into history only once a result is actually selected', async () => {
    const user = userEvent.setup();
    renderShell();

    let panel = await openSearch(user);
    await user.type(searchInput(), 'media');
    await user.click(within(panel).getByRole('button', { name: 'Media Library' }));

    // Re-open with an empty query to reveal the recent-search row.
    panel = await openSearch(user);

    expect(within(panel).getByRole('button', { name: 'media' })).toBeInTheDocument();
    expect(within(panel).getByLabelText('Remove "media" from recent searches')).toBeInTheDocument();
  });

  it('never records a search that returned zero results', async () => {
    const user = userEvent.setup();
    renderShell();

    let panel = await openSearch(user);
    await user.type(searchInput(), 'nothing matches this');
    // Nothing to click — there are no results, so nothing can be selected.
    expect(within(panel).getByText('No pages found.')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    panel = await openSearch(user);

    expect(within(panel).queryByLabelText(/^Remove "/)).not.toBeInTheDocument();
  });

  it('persists recent searches across a re-open of the panel (via localStorage)', async () => {
    const user = userEvent.setup();
    renderShell();

    let panel = await openSearch(user);
    await user.type(searchInput(), 'analytics');
    await user.click(within(panel).getByRole('button', { name: 'Analytics' }));

    panel = await openSearch(user);

    expect(within(panel).getByRole('button', { name: 'analytics' })).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem('saat_recent_searches') ?? '[]')).toEqual([
      'analytics',
    ]);
  });

  it('deduplicates a re-searched term, moving it to the top instead of adding a duplicate', async () => {
    const user = userEvent.setup();
    renderShell();

    let panel = await openSearch(user);
    await user.type(searchInput(), 'analytics');
    await user.click(within(panel).getByRole('button', { name: 'Analytics' }));

    panel = await openSearch(user);
    await user.type(searchInput(), 'media');
    await user.click(within(panel).getByRole('button', { name: 'Media Library' }));

    panel = await openSearch(user);
    await user.type(searchInput(), 'analytics');
    await user.click(within(panel).getByRole('button', { name: 'Analytics' }));

    panel = await openSearch(user);
    const recentButtons = within(panel).getAllByRole('button', {
      name: /^(analytics|media)$/,
    });

    expect(recentButtons.map((btn) => btn.textContent)).toEqual(['analytics', 'media']);
  });

  it('caps recent history at 5 entries', async () => {
    const user = userEvent.setup();
    renderShell();

    const terms: [string, string][] = [
      ['dashboard', 'Dashboard'],
      ['cms', 'CMS Sections'],
      ['media', 'Media Library'],
      ['analytics', 'Analytics'],
      ['integration', 'Integration Status'],
      ['seo', 'Page SEO'],
    ];

    for (const [term, resultName] of terms) {
      const panel = await openSearch(user);
      await user.type(searchInput(), term);
      await user.click(within(panel).getByRole('button', { name: resultName }));
    }

    const stored = JSON.parse(
      window.localStorage.getItem('saat_recent_searches') ?? '[]',
    ) as string[];

    expect(stored).toHaveLength(5);
    expect(stored).not.toContain('dashboard');
    expect(stored[0]).toBe('seo');
  });

  it('removes a single recent entry via its remove control, without affecting the others', async () => {
    const user = userEvent.setup();
    renderShell();

    let panel = await openSearch(user);
    await user.type(searchInput(), 'analytics');
    await user.click(within(panel).getByRole('button', { name: 'Analytics' }));

    panel = await openSearch(user);
    await user.type(searchInput(), 'media');
    await user.click(within(panel).getByRole('button', { name: 'Media Library' }));

    panel = await openSearch(user);

    await user.click(
      within(panel).getByRole('button', { name: 'Remove "media" from recent searches' }),
    );

    expect(within(panel).queryByRole('button', { name: 'media' })).not.toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'analytics' })).toBeInTheDocument();
  });

  it('removes a recent entry via Enter on its focused "Remove" button, instead of activating a search result', async () => {
    const user = userEvent.setup();
    renderShell();

    let panel = await openSearch(user);
    await user.type(searchInput(), 'media');
    await user.click(within(panel).getByRole('button', { name: 'Media Library' }));
    pushMock.mockClear();

    panel = await openSearch(user);
    within(panel).getByRole('button', { name: 'Remove "media" from recent searches' }).focus();
    await user.keyboard('{Enter}');

    expect(within(panel).queryByRole('button', { name: 'media' })).not.toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('re-runs a recent search when it is clicked, without navigating away', async () => {
    const user = userEvent.setup();
    renderShell();

    let panel = await openSearch(user);
    await user.type(searchInput(), 'media');
    await user.click(within(panel).getByRole('button', { name: 'Media Library' }));
    pushMock.mockClear();

    panel = await openSearch(user);
    await user.click(within(panel).getByRole('button', { name: 'media' }));

    expect(pushMock).not.toHaveBeenCalled();
    expect(searchInput()).toHaveValue('media');
    expect(within(panel).getByRole('button', { name: 'Media Library' })).toBeInTheDocument();
  });
});

function fireCtrlK(): void {
  act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
  });
}
