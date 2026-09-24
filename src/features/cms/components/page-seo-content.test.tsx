import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PageSeoContent } from './page-seo-content';

const { fetchSeoSettingsMock, updateSeoSettingsMock } = vi.hoisted(() => ({
  fetchSeoSettingsMock: vi.fn(),
  updateSeoSettingsMock: vi.fn(),
}));

vi.mock('../api/seo-settings-api', () => ({
  fetchSeoSettings: fetchSeoSettingsMock,
  updateSeoSettings: updateSeoSettingsMock,
}));

vi.mock('@/features/site-settings/components/media-picker-dialog', () => ({
  MediaPickerDialog: () => null,
}));

const baseSeo = {
  id: 'seo-1',
  project: 'WASH' as const,
  pagePath: 'Home',
  language: 'EN' as const,
  slug: 'home',
  metaTitle: 'Saat Wash Home',
  metaDescription: 'Clean water for every home.',
  openGraphTitle: 'Saat Wash',
  openGraphDescription: 'Wash page description',
  openGraphImageId: 'media-og-1',
  openGraphImageUrl: '/public/media/media-og-1/file',
  canonicalUrl: 'https://example.com/home',
  robotsIndex: true,
  robotsFollow: false,
  includeInSitemap: true,
  updatedBy: null,
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
};

function renderPage(slug: 'wash' | 'water' = 'wash') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  const view = render(
    <QueryClientProvider client={queryClient}>
      <PageSeoContent slug={slug} />
    </QueryClientProvider>,
  );

  return { ...view, queryClient };
}

beforeEach(() => {
  fetchSeoSettingsMock.mockReset();
  updateSeoSettingsMock.mockReset();
  fetchSeoSettingsMock.mockResolvedValue(baseSeo);
  updateSeoSettingsMock.mockResolvedValue(baseSeo);
});

describe('PageSeoContent', () => {
  it('loads the shared SEO record for the selected project page and language', async () => {
    renderPage();

    expect(await screen.findByDisplayValue('Saat Wash Home')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Clean water for every home.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('https://example.com/home')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Allow Following Links' })).not.toBeChecked();
    expect(fetchSeoSettingsMock).toHaveBeenCalledWith('WASH', 'Home', 'EN');
  });

  it('saves only page SEO with the selected project, page, language, and normalized payload', async () => {
    const user = userEvent.setup();
    renderPage();

    const title = await screen.findByDisplayValue('Saat Wash Home');
    await user.clear(title);
    await user.type(title, '  Updated page title  ');
    await user.click(screen.getByRole('switch', { name: 'Include in Sitemap' }));
    await user.click(screen.getByRole('button', { name: 'Save Page SEO' }));

    await waitFor(() => {
      expect(updateSeoSettingsMock).toHaveBeenCalledWith('WASH', 'Home', 'EN', {
        metaTitle: 'Updated page title',
        metaDescription: 'Clean water for every home.',
        openGraphTitle: 'Saat Wash',
        openGraphDescription: 'Wash page description',
        openGraphImageId: 'media-og-1',
        canonicalUrl: 'https://example.com/home',
        slug: 'home',
        robotsIndex: true,
        robotsFollow: false,
        includeInSitemap: false,
      });
    });
  });

  it('loads a different shared page record when the page selector changes', async () => {
    const user = userEvent.setup();
    fetchSeoSettingsMock.mockImplementation(async (_project: string, pageKey: string) => ({
      ...baseSeo,
      pagePath: pageKey,
      metaTitle: `Saat Wash ${pageKey}`,
    }));
    renderPage();

    await screen.findByDisplayValue('Saat Wash Home');
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'About' }));

    expect(await screen.findByDisplayValue('Saat Wash About')).toBeInTheDocument();
    expect(fetchSeoSettingsMock).toHaveBeenCalledWith('WASH', 'About', 'EN');
  });

  it('preserves dirty SEO drafts when the active page query refetches', async () => {
    const user = userEvent.setup();
    const { queryClient } = renderPage();

    const title = await screen.findByDisplayValue('Saat Wash Home');
    await user.clear(title);
    await user.type(title, 'Unsaved draft title');

    fetchSeoSettingsMock.mockResolvedValue({
      ...baseSeo,
      metaTitle: 'Server refreshed title',
    });
    await queryClient.invalidateQueries({ queryKey: ['seo-settings', 'WASH', 'Home', 'EN'] });

    await waitFor(() => {
      expect(fetchSeoSettingsMock).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByDisplayValue('Unsaved draft title')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('Server refreshed title')).not.toBeInTheDocument();
  });

  it('keeps the SEO record scoped to the page rather than an individual section', async () => {
    renderPage('water');

    expect(await screen.findByDisplayValue('Saat Wash Home')).toBeInTheDocument();
    expect(fetchSeoSettingsMock).toHaveBeenCalledWith('WATER', 'Home', 'EN');
    expect(screen.queryByText('Section')).not.toBeInTheDocument();
  });

  it('locks page, language, and media selection while a save is in flight', async () => {
    const user = userEvent.setup();
    let resolveSave!: (value: typeof baseSeo) => void;
    updateSeoSettingsMock.mockReturnValue(
      new Promise((resolve) => {
        resolveSave = resolve;
      }),
    );
    renderPage();

    await screen.findByDisplayValue('Saat Wash Home');
    await user.click(screen.getByRole('button', { name: 'Save Page SEO' }));

    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByRole('tab', { name: 'English (EN)' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Khmer (KM)' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('textbox', { name: 'Meta Title' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Allow Search Indexing' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('switch', { name: 'Allow Following Links' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Change Image' })).toBeDisabled();

    resolveSave(baseSeo);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save Page SEO' })).toBeEnabled();
    });
  });
});
