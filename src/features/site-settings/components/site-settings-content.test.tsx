import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MediaAsset, MediaListApiResponse } from '@/features/media/types';

import type { SiteSettings } from '../types';
import { SiteSettingsContent } from './site-settings-content';

const { fetchSiteSettingsMock, updateSiteSettingsMock, fetchMediaListMock, uploadMediaMock } =
  vi.hoisted(() => ({
    fetchSiteSettingsMock: vi.fn(),
    updateSiteSettingsMock: vi.fn(),
    fetchMediaListMock: vi.fn(),
    uploadMediaMock: vi.fn(),
  }));

vi.mock('../api/site-settings-api', () => ({
  fetchSiteSettings: fetchSiteSettingsMock,
  updateSiteSettings: updateSiteSettingsMock,
}));

vi.mock('@/features/media/api/media-api', () => ({
  fetchMediaList: fetchMediaListMock,
  uploadMedia: uploadMediaMock,
}));

const baseSettings: SiteSettings = {
  id: 'setting-1',
  project: 'WATER',
  brandName: 'SAAT Water',
  logoMediaId: null,
  logoMedia: null,
  faviconMediaId: null,
  faviconMedia: null,
  contactEmail: 'info@saatwater.com',
  contactPhone: '+855 23 000 000',
  addressText: 'Phnom Penh, Cambodia',
  socialLinks: { facebook: 'https://facebook.com/saatwater' },
  defaultLanguage: 'EN',
  footerTextEn: 'Trusted clean-water solutions.',
  footerTextKm: 'ដំណោះស្រាយទឹកស្អាតដែលអាចទុកចិត្តបាន។',
  maintenanceMode: false,
  updatedBy: null,
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-09-01T00:00:00.000Z',
};

const pickerMedia: MediaAsset = {
  id: 'media-1',
  project: 'GENERAL',
  originalFilename: 'saat-logo.png',
  storageKey: 'general/saat-logo.png',
  publicUrl: '/public/media/media-1/file',
  mediaType: 'IMAGE',
  mimeType: 'image/png',
  fileSizeBytes: '1024',
  width: 200,
  height: 200,
  altText: null,
  caption: null,
  uploadedBy: 'user-1',
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
  deletedAt: null,
  usageCount: 0,
};

const pickerListResponse: MediaListApiResponse = {
  data: [pickerMedia],
  meta: { page: 1, limit: 8, total: 1, totalPages: 1 },
};

function renderContent() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <SiteSettingsContent slug="water" />
    </QueryClientProvider>,
  );

  return { ...utils, queryClient };
}

beforeEach(() => {
  fetchSiteSettingsMock.mockReset();
  updateSiteSettingsMock.mockReset();
  fetchMediaListMock.mockReset();
  uploadMediaMock.mockReset();

  fetchSiteSettingsMock.mockResolvedValue(baseSettings);
  fetchMediaListMock.mockResolvedValue(pickerListResponse);
});

describe('SiteSettingsContent', () => {
  it('loads existing settings into the form and disables save until something changes', async () => {
    renderContent();

    const brandInput = await screen.findByDisplayValue('SAAT Water');
    expect(brandInput).toBeInTheDocument();
    expect(screen.getByDisplayValue('info@saatwater.com')).toBeInTheDocument();

    const saveButtons = screen.getAllByRole('button', { name: 'Save Settings' });
    saveButtons.forEach((button) => expect(button).toBeDisabled());
  });

  it('shows the already-configured logo and favicon on load, not "No logo/favicon selected"', async () => {
    fetchSiteSettingsMock.mockResolvedValue({
      ...baseSettings,
      logoMediaId: 'media-logo-1',
      logoMedia: {
        id: 'media-logo-1',
        publicUrl: '/public/media/media-logo-1/file',
        originalFilename: 'saat-logo.png',
      },
      faviconMediaId: 'media-favicon-1',
      faviconMedia: {
        id: 'media-favicon-1',
        publicUrl: '/public/media/media-favicon-1/file',
        originalFilename: 'favicon.png',
      },
    });

    renderContent();

    await screen.findByDisplayValue('SAAT Water');

    expect(await screen.findByText('saat-logo.png')).toBeInTheDocument();
    expect(screen.getByText('favicon.png')).toBeInTheDocument();
    expect(screen.queryByText('No logo selected')).not.toBeInTheDocument();
    expect(screen.queryByText('No favicon selected')).not.toBeInTheDocument();

    const saveButtons = screen.getAllByRole('button', { name: 'Save Settings' });
    saveButtons.forEach((button) => expect(button).toBeDisabled());
  });

  it('submits only the field the admin actually edited, not the whole snapshot', async () => {
    const user = userEvent.setup();
    updateSiteSettingsMock.mockResolvedValue({ ...baseSettings, brandName: 'SAAT Water Co.' });

    renderContent();

    const brandInput = await screen.findByDisplayValue('SAAT Water');
    await user.clear(brandInput);
    await user.type(brandInput, 'SAAT Water Co.');

    const [saveButton] = screen.getAllByRole('button', { name: 'Save Settings' });
    expect(saveButton).toBeEnabled();
    await user.click(saveButton);

    // Only brandName was touched — contactEmail, logoMediaId, etc. must be
    // omitted entirely so a concurrent admin's edit to those fields survives.
    await waitFor(() => {
      expect(updateSiteSettingsMock).toHaveBeenCalledWith('WATER', { brandName: 'SAAT Water Co.' });
    });
  });

  it('preserves default language management and submits only the changed language', async () => {
    const user = userEvent.setup();
    updateSiteSettingsMock.mockResolvedValue({ ...baseSettings, defaultLanguage: 'KM' });

    renderContent();

    await screen.findByDisplayValue('SAAT Water');
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'Khmer' }));

    const [saveButton] = screen.getAllByRole('button', { name: 'Save Settings' });
    await user.click(saveButton);

    await waitFor(() => {
      expect(updateSiteSettingsMock).toHaveBeenCalledWith('WATER', {
        defaultLanguage: 'KM',
      });
    });
  });

  it('does not overwrite an unsaved edit when the settings query refetches in the background', async () => {
    const user = userEvent.setup();
    const { queryClient } = renderContent();

    const footerInput = await screen.findByDisplayValue('Trusted clean-water solutions.');
    await user.clear(footerInput);
    await user.type(footerInput, 'My unsaved footer edit');

    // Simulate another admin's change landing via a background refetch
    // (React Query's staleTime/focus-refetch) while this admin is still
    // mid-edit and hasn't saved.
    fetchSiteSettingsMock.mockResolvedValue({ ...baseSettings, maintenanceMode: true });
    void queryClient.invalidateQueries({ queryKey: ['site-settings', 'WATER'] });

    await waitFor(() => {
      expect(fetchSiteSettingsMock).toHaveBeenCalledTimes(2);
    });

    expect(screen.getByDisplayValue('My unsaved footer edit')).toBeInTheDocument();
  });

  it('loads and submits English and Khmer footer text separately', async () => {
    const user = userEvent.setup();
    updateSiteSettingsMock.mockResolvedValue({
      ...baseSettings,
      footerTextEn: 'Updated English footer',
      footerTextKm: 'Updated Khmer footer',
    });

    renderContent();

    const englishFooter = await screen.findByDisplayValue('Trusted clean-water solutions.');
    await user.clear(englishFooter);
    await user.type(englishFooter, 'Updated English footer');

    await user.click(screen.getByRole('tab', { name: /Khmer/ }));
    const khmerFooter = await screen.findByDisplayValue('ដំណោះស្រាយទឹកស្អាតដែលអាចទុកចិត្តបាន។');
    await user.clear(khmerFooter);
    await user.type(khmerFooter, 'Updated Khmer footer');

    const [saveButton] = screen.getAllByRole('button', { name: 'Save Settings' });
    await user.click(saveButton);

    await waitFor(() => {
      expect(updateSiteSettingsMock).toHaveBeenCalledWith('WATER', {
        footerTextEn: 'Updated English footer',
        footerTextKm: 'Updated Khmer footer',
      });
    });
  });

  it('lets the admin pick a logo from the media library and marks the form dirty', async () => {
    const user = userEvent.setup();
    renderContent();

    await screen.findByDisplayValue('SAAT Water');

    const setLogoButton = screen.getByRole('button', { name: 'Set Logo' });
    await user.click(setLogoButton);

    const image = await screen.findByTitle('saat-logo.png');
    await user.click(image);

    expect(await screen.findByText('saat-logo.png')).toBeInTheDocument();
    const [saveButton] = screen.getAllByRole('button', { name: 'Save Settings' });
    expect(saveButton).toBeEnabled();
  });

  it('requires confirmation before enabling maintenance mode', async () => {
    const user = userEvent.setup();
    renderContent();

    await screen.findByDisplayValue('SAAT Water');

    const toggle = screen.getByRole('switch');
    await user.click(toggle);

    // Rendered through the accessible Dialog primitive (role="dialog"), not
    // a plain, unfocusable div — screen readers announce it and Escape/focus
    // trapping work.
    const dialog = await screen.findByRole('dialog', { name: 'Enable maintenance mode?' });
    expect(dialog).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Enable Maintenance Mode' }));

    await waitFor(() => {
      expect(screen.queryByText('Enable maintenance mode?')).not.toBeInTheDocument();
    });

    const [saveButton] = screen.getAllByRole('button', { name: 'Save Settings' });
    expect(saveButton).toBeEnabled();
  });
});
