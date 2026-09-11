import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SaatMenuSettings } from '../types';
import { SaatMenuSettingsContent } from './saatmenu-settings-content';

const { fetchSaatMenuSettingsMock, updateSaatMenuSettingsMock, testSaatMenuConnectionMock } =
  vi.hoisted(() => ({
    fetchSaatMenuSettingsMock: vi.fn(),
    updateSaatMenuSettingsMock: vi.fn(),
    testSaatMenuConnectionMock: vi.fn(),
  }));

vi.mock('../api/saatmenu-settings-api', () => ({
  fetchSaatMenuSettings: fetchSaatMenuSettingsMock,
  updateSaatMenuSettings: updateSaatMenuSettingsMock,
  testSaatMenuConnection: testSaatMenuConnectionMock,
}));

const baseSettings: SaatMenuSettings = {
  id: 'setting-1',
  project: 'WATER',
  merchantId: 'saat-water-merchant',
  apiKeyMasked: '********',
  hasApiKey: true,
  apiBaseUrl: 'https://api.saatmenu.example',
  webhookUrl: null,
  checkoutReturnUrl: null,
  isEnabled: true,
  latestConnectionStatus: 'CONNECTED',
  lastCheckedAt: '2026-09-01T00:00:00.000Z',
  updatedBy: null,
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-09-01T00:00:00.000Z',
};

function renderContent() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <SaatMenuSettingsContent slug="water" />
    </QueryClientProvider>,
  );

  return { ...utils, queryClient };
}

beforeEach(() => {
  fetchSaatMenuSettingsMock.mockReset();
  updateSaatMenuSettingsMock.mockReset();
  testSaatMenuConnectionMock.mockReset();

  fetchSaatMenuSettingsMock.mockResolvedValue(baseSettings);
});

describe('SaatMenuSettingsContent', () => {
  it('loads existing settings into the form and disables save until something changes', async () => {
    renderContent();

    expect(await screen.findByDisplayValue('saat-water-merchant')).toBeInTheDocument();
    expect(screen.getByDisplayValue('https://api.saatmenu.example')).toBeInTheDocument();
    expect(screen.getByDisplayValue('********')).toBeInTheDocument();

    const saveButtons = screen.getAllByRole('button', { name: 'Save Settings' });
    saveButtons.forEach((button) => expect(button).toBeDisabled());
  });

  it('associates every field with its label for screen readers', async () => {
    renderContent();
    await screen.findByDisplayValue('saat-water-merchant');

    expect(screen.getByLabelText(/merchant id/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^api key/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/base url/i)).toBeInTheDocument();
  });

  it('never shows Webhook URL or Return URL fields', async () => {
    renderContent();

    await screen.findByDisplayValue('saat-water-merchant');

    expect(screen.queryByText(/webhook url/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/return url/i)).not.toBeInTheDocument();
  });

  it('submits only the field the admin actually edited, not the whole snapshot', async () => {
    const user = userEvent.setup();
    updateSaatMenuSettingsMock.mockResolvedValue({
      ...baseSettings,
      merchantId: 'saat-water-merchant-2',
    });

    renderContent();

    const merchantInput = await screen.findByDisplayValue('saat-water-merchant');
    await user.clear(merchantInput);
    await user.type(merchantInput, 'saat-water-merchant-2');

    const [saveButton] = screen.getAllByRole('button', { name: 'Save Settings' });
    expect(saveButton).toBeEnabled();
    await user.click(saveButton);

    await waitFor(() => {
      expect(updateSaatMenuSettingsMock).toHaveBeenCalledWith('WATER', {
        merchantId: 'saat-water-merchant-2',
      });
    });
  });

  it('never sends the masked placeholder as a real API key', async () => {
    renderContent();

    await screen.findByDisplayValue('saat-water-merchant');

    // The masked field is read-only; there is no way to type into it.
    const maskedInput = screen.getByDisplayValue('********');
    expect(maskedInput).toHaveAttribute('readonly');
  });

  it('replaces the API key only when Replace is used, and lets the admin cancel back to the masked view', async () => {
    const user = userEvent.setup();
    updateSaatMenuSettingsMock.mockResolvedValue(baseSettings);

    renderContent();

    await screen.findByDisplayValue('saat-water-merchant');

    await user.click(screen.getByRole('button', { name: 'Replace' }));

    const keyInput = screen.getByPlaceholderText('Paste the new SaatMenu API key');
    expect(keyInput).toBeInTheDocument();

    // Save is not enabled just from clicking Replace with nothing typed.
    let saveButtons = screen.getAllByRole('button', { name: 'Save Settings' });
    saveButtons.forEach((button) => expect(button).toBeDisabled());

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByDisplayValue('********')).toBeInTheDocument();
    saveButtons = screen.getAllByRole('button', { name: 'Save Settings' });
    saveButtons.forEach((button) => expect(button).toBeDisabled());

    await user.click(screen.getByRole('button', { name: 'Replace' }));
    await user.type(
      screen.getByPlaceholderText('Paste the new SaatMenu API key'),
      'new-secret-key',
    );

    const [saveButton] = screen.getAllByRole('button', { name: 'Save Settings' });
    expect(saveButton).toBeEnabled();
    await user.click(saveButton);

    await waitFor(() => {
      expect(updateSaatMenuSettingsMock).toHaveBeenCalledWith('WATER', {
        apiKey: 'new-secret-key',
      });
    });
  });

  it('requires an API key before first-time creation can be saved', async () => {
    const user = userEvent.setup();
    fetchSaatMenuSettingsMock.mockResolvedValue(null);

    renderContent();

    const merchantInput = await screen.findByLabelText(/merchant id/i);
    await user.type(merchantInput, 'saat-wash-merchant');
    await user.type(screen.getByLabelText(/base url/i), 'https://api.saatmenu.example');

    const [saveButton] = screen.getAllByRole('button', { name: 'Save Settings' });
    await user.click(saveButton);

    expect(
      await screen.findByText('An API key is required to set up this merchant.'),
    ).toBeInTheDocument();
    expect(updateSaatMenuSettingsMock).not.toHaveBeenCalled();
  });

  it('disables Test Connection while there are unsaved changes', async () => {
    const user = userEvent.setup();
    renderContent();

    const merchantInput = await screen.findByDisplayValue('saat-water-merchant');
    expect(screen.getByRole('button', { name: /test connection/i })).toBeEnabled();

    await user.type(merchantInput, '-2');

    expect(screen.getByRole('button', { name: /test connection/i })).toBeDisabled();
  });

  it('runs a connection test and surfaces the result', async () => {
    const user = userEvent.setup();
    testSaatMenuConnectionMock.mockResolvedValue({
      status: 'CONNECTED',
      provider: 'SaatMenu',
      lastChecked: '2026-09-10T00:00:00.000Z',
      responseTimeMs: 184,
    });

    renderContent();

    await screen.findByDisplayValue('saat-water-merchant');
    await user.click(screen.getByRole('button', { name: /test connection/i }));

    await waitFor(() => {
      expect(testSaatMenuConnectionMock).toHaveBeenCalledWith('WATER');
    });

    expect(await screen.findByText(/successful.*184 ms/i)).toBeInTheDocument();
  });
});
