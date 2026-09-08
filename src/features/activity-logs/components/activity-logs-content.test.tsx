import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuditLog, AuditLogListResponse } from '../types';
import { ActivityLogsContent } from './activity-logs-content';

const { fetchAuditLogsMock, exportAuditLogsMock } = vi.hoisted(() => ({
  fetchAuditLogsMock: vi.fn(),
  exportAuditLogsMock: vi.fn(),
}));

vi.mock('../api/activity-logs-api', () => ({
  fetchAuditLogs: fetchAuditLogsMock,
  exportAuditLogs: exportAuditLogsMock,
}));

function makeMeta(total: number, limit: number, page = 1): AuditLogListResponse['meta'] {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

const sampleLogs: AuditLog[] = [
  {
    id: 'log-1',
    actorUserId: 'user-1',
    actor: { id: 'user-1', fullName: 'Admin Rasy', email: 'admin@saat.com' },
    project: 'WATER',
    action: 'SECTION_PUBLISHED',
    entityType: 'CMS_SECTION',
    entityId: 'section-1',
    description: 'Published "Hero — Home" after preview.',
    metadata: null,
    ipAddress: '203.0.113.4',
    userAgent: 'Mozilla/5.0',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'log-2',
    actorUserId: null,
    actor: null,
    project: null,
    action: 'LOGIN',
    entityType: 'USER',
    entityId: null,
    description: 'Successful administrator login.',
    metadata: null,
    ipAddress: '198.51.100.7',
    userAgent: 'Mozilla/5.0',
    createdAt: new Date().toISOString(),
  },
];

function renderContent() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ActivityLogsContent />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  fetchAuditLogsMock.mockReset();
  exportAuditLogsMock.mockReset();

  fetchAuditLogsMock.mockImplementation(
    (params: { limit: number; entityType?: string; fromDate?: string; page?: number }) => {
      if (params.limit === 1) {
        if (params.entityType === 'CMS_SECTION')
          return Promise.resolve({ data: [], meta: makeMeta(5, 1) });
        if (params.entityType === 'MEDIA_ASSET')
          return Promise.resolve({ data: [], meta: makeMeta(3, 1) });
        if (params.entityType === 'USER')
          return Promise.resolve({ data: [], meta: makeMeta(2, 1) });
        if (params.entityType === 'SAATMENU_SETTING')
          return Promise.resolve({ data: [], meta: makeMeta(1, 1) });
        if (params.entityType === 'SITE_SETTING')
          return Promise.resolve({ data: [], meta: makeMeta(1, 1) });
        if (params.fromDate) return Promise.resolve({ data: [], meta: makeMeta(6, 1) });
        return Promise.resolve({ data: [], meta: makeMeta(20, 1) });
      }

      return Promise.resolve({
        data: sampleLogs,
        meta: makeMeta(sampleLogs.length, params.limit, params.page ?? 1),
      });
    },
  );

  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn(() => 'blob:export-url'),
    revokeObjectURL: vi.fn(),
  });
});

describe('ActivityLogsContent', () => {
  it('renders real log rows with humanized labels, not the mockup placeholder text', async () => {
    renderContent();

    expect(await screen.findByText('Published "Hero — Home" after preview.')).toBeInTheDocument();

    const publishedRow = screen.getByText('Published "Hero — Home" after preview.').closest('tr');
    expect(publishedRow).not.toBeNull();
    expect(within(publishedRow as HTMLElement).getByText('SECTION PUBLISHED')).toBeInTheDocument();
    expect(within(publishedRow as HTMLElement).getByText('CMS Section')).toBeInTheDocument();
    expect(within(publishedRow as HTMLElement).getByText('SAAT Water')).toBeInTheDocument();
    expect(within(publishedRow as HTMLElement).getByText('Admin Rasy')).toBeInTheDocument();
  });

  it('shows System and Global for a log with no actor and no project', async () => {
    renderContent();

    const loginRow = (await screen.findByText('Successful administrator login.')).closest('tr');
    expect(loginRow).not.toBeNull();
    expect(within(loginRow as HTMLElement).getByText('System')).toBeInTheDocument();
    expect(within(loginRow as HTMLElement).getByText('Global')).toBeInTheDocument();
  });

  it('computes summary cards from grouped entityType and date-range counts', async () => {
    renderContent();

    expect(await screen.findByText('20')).toBeInTheDocument(); // Total Events
    expect(screen.getByText('6')).toBeInTheDocument(); // Today
    expect(screen.getByText('8')).toBeInTheDocument(); // Content Changes = 5 + 3
    expect(screen.getByText('4')).toBeInTheDocument(); // System / Auth = 2 + 1 + 1
  });

  it('sends the GLOBAL sentinel and resets to page 1 when the project filter changes', async () => {
    const user = userEvent.setup();
    renderContent();

    await screen.findByText('Published "Hero — Home" after preview.');
    fetchAuditLogsMock.mockClear();

    await user.selectOptions(screen.getByDisplayValue('All Projects'), 'GLOBAL');

    await waitFor(() => {
      expect(fetchAuditLogsMock).toHaveBeenCalledWith(
        expect.objectContaining({ project: 'GLOBAL', page: 1 }),
      );
    });
  });

  it('filters the currently loaded rows client-side without issuing a new request', async () => {
    const user = userEvent.setup();
    renderContent();

    await screen.findByText('Published "Hero — Home" after preview.');
    const callsBeforeTyping = fetchAuditLogsMock.mock.calls.length;

    await user.type(screen.getByPlaceholderText('Filter loaded results...'), 'login');

    expect(screen.queryByText('Published "Hero — Home" after preview.')).not.toBeInTheDocument();
    expect(screen.getByText('Successful administrator login.')).toBeInTheDocument();
    expect(fetchAuditLogsMock.mock.calls.length).toBe(callsBeforeTyping);
  });

  it('exports the CSV using the active filters and triggers a download', async () => {
    const user = userEvent.setup();
    exportAuditLogsMock.mockResolvedValue({
      data: 'Time,Admin\n',
      filename: 'activity-logs-export-2026-09-08.csv',
    });

    renderContent();
    await screen.findByText('Published "Hero — Home" after preview.');

    await user.click(screen.getByRole('button', { name: /export logs/i }));

    await waitFor(() => {
      expect(exportAuditLogsMock).toHaveBeenCalledWith(
        expect.objectContaining({ fromDate: expect.any(String), toDate: expect.any(String) }),
      );
    });
    expect(URL.createObjectURL).toHaveBeenCalled();
  });
});
